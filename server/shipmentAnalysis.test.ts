import { describe, expect, it } from "vitest";
import type { DeceasedProductionRecord, ProductionData, ProductionRomaneio } from "../drizzle/schema";
import { analisarDesempenhoCliente, analisarPrazosIndividuais, calculateProductionDays } from "./shipmentAnalysis";

const manifest = (id: number, numero: string, cliente: string, envio: string | null, mes = "JANEIRO", ano = 2026): ProductionRomaneio => ({
  id,
  userId: 1,
  uploadId: 1,
  numero,
  clienteDestinatario: cliente,
  periodoMes: mes,
  periodoAno: ano,
  dataEnvio: envio ? new Date(`${envio}T00:00:00.000Z`) : null,
  status: "identificado",
  observacao: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
});

const record = (id: number, romaneioId: number, nome: string, cliente: string, cadastro: string, envio: string | null, prazoDias = 30): DeceasedProductionRecord => ({
  id,
  userId: 1,
  romaneioId,
  productionDataId: id,
  nomeFalecido: nome,
  clienteProducao: cliente,
  tipoPlaca: "RET - 8x20",
  medidaPlaca: "8x20",
  dataCadastro: new Date(`${cadastro}T00:00:00.000Z`),
  dataEnvio: envio ? new Date(`${envio}T00:00:00.000Z`) : null,
  prazoDias,
  dataLimite: new Date(`${cadastro}T00:00:00.000Z`),
  quantidadePlacas: 1,
  vinculoStatus: "confirmado",
  divergenciaCliente: 0,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
});

const production = (id: number, romaneio: string, cliente: string, quantidade: number, mes = "JANEIRO"): ProductionData => ({
  id,
  userId: 1,
  uploadId: 1,
  romaneio,
  cliente,
  tipoPlaca: "RET - 8x20",
  quantidade,
  mes,
  ano: 2026,
  pdfFileName: "romaneio.pdf",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
});

describe("análise estruturada de romaneios e prazos", () => {
  const manifests = [
    manifest(1, "R-100", "Funerária Alfa", "2026-01-10"),
    manifest(2, "R-101", "Funerária Alfa", "2026-02-10", "FEVEREIRO"),
    manifest(3, "R-200", "Funerária Alva", "2026-02-11", "FEVEREIRO"),
    manifest(4, "R-102", "Funerária Alfa", null, "FEVEREIRO"),
  ];
  const records = [
    record(1, 1, "João da Silva", "Funerária Alfa", "2026-01-01", "2026-01-10"),
    record(2, 1, "Maria da Silva", "Funerária Alfa", "2026-01-03", "2026-01-10"),
    record(3, 2, "Pedro Oliveira", "Funerária Alfa", "2026-02-01", "2026-02-10"),
    record(4, 3, "Nome semelhante", "Funerária Alva", "2026-02-02", "2026-02-11"),
  ];
  const productionRows = [
    production(1, "R-100", "Funerária Alfa", 2),
    production(2, "R-101", "Funerária Alfa", 1, "FEVEREIRO"),
    production(3, "R-200", "Funerária Alva", 1, "FEVEREIRO"),
  ];

  it("consulta o último romaneio e calcula tempo individual e média do envio", () => {
    const result = analisarDesempenhoCliente({ cliente: "Funerária Alfa", manifests, records, production: productionRows });
    expect(result.ultimoEnvio?.numero).toBe("R-101");
    expect(result.ultimoEnvio?.quantidadeFalecidos).toBe(1);
    expect(result.ultimoEnvio?.falecidos[0].tempoProducaoDias).toBe(9);
    expect(result.ultimoEnvio?.tempoMedioProducaoDias).toBe(9);
  });

  it("preserva o histórico completo e não confunde clientes com nomes semelhantes", () => {
    const alfa = analisarDesempenhoCliente({ cliente: "Funerária Alfa", manifests, records, production: productionRows });
    const alva = analisarDesempenhoCliente({ cliente: "Funerária Alva", manifests, records, production: productionRows });
    expect(alfa.historico.map(item => item.numero)).toEqual(["R-101", "R-100", "R-102"]);
    expect(alfa.totalPlacasPeriodo).toBe(3);
    expect(alva.historico.map(item => item.numero)).toEqual(["R-200"]);
    expect(alva.ultimoEnvio?.falecidos[0].nomeFalecido).toBe("Nome semelhante");
  });

  it("mantém o prazo individual mesmo quando existe outro romaneio do mesmo cliente", () => {
    const open = record(10, 4, "Ainda não enviado", "Funerária Alfa", "2026-02-01", null, 30);
    const result = analisarPrazosIndividuais({ records: [open], manifests, now: new Date("2026-02-15T00:00:00.000Z") });
    expect(result.registros[0]).toMatchObject({ numeroRomaneio: "R-102", diasTranscorridos: 14, diasRestantes: 16, situacao: "AGUARDANDO_ENVIO" });
  });

  it("inclui registros ainda sem romaneio e calcula o prazo desde o próprio cadastro", () => {
    const unshipped = { ...record(11, 4, "Pendente sem romaneio", "Funerária Alfa", "2026-02-01", null), romaneioId: null };
    const result = analisarPrazosIndividuais({ records: [unshipped], manifests, now: new Date("2026-02-15T00:00:00.000Z") });
    expect(result.registros[0]).toMatchObject({ nomeFalecido: "Pendente sem romaneio", cliente: "Funerária Alfa", numeroRomaneio: null, diasTranscorridos: 14, diasRestantes: 16, situacao: "AGUARDANDO_ENVIO" });
  });

  it("separa enviados, atrasados, próximos do vencimento e divergências", () => {
    const rows = [
      record(20, 1, "Enviado", "Funerária Alfa", "2026-01-01", "2026-01-10"),
      record(21, 4, "Atrasado", "Funerária Alfa", "2025-12-01", null, 30),
      record(22, 4, "Próximo", "Funerária Alfa", "2025-01-01", null, 395),
    ];
    const result = analisarPrazosIndividuais({ records: rows, manifests, now: new Date("2026-01-29T00:00:00.000Z") });
    expect(result.resumo.enviados).toBe(1);
    expect(result.resumo.atrasados).toBe(1);
    expect(result.resumo.proximosVencimento).toBe(1);
    expect(calculateProductionDays(new Date("2026-01-01T00:00:00Z"), new Date("2026-01-10T00:00:00Z"))).toBe(9);
  });
});
