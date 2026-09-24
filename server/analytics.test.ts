import { describe, it, expect } from "vitest";
import {
  calcularKPIs,
  calcularMetricasAvancadas,
  criarRanking,
  obterTopProdutos,
  agruparPorMes,
  agruparPorMesOrdenado,
  formatarTabelaProducao,
} from "./analytics";
import { ProductionData } from "../drizzle/schema";

// Mock data
const mockData: ProductionData[] = [
  {
    id: 1,
    userId: 1,
    romaneio: "001",
    cliente: "CLIENTE A",
    tipoPlaca: "RET - 8x20cm",
    quantidade: 100,
    mes: "JANEIRO",
    ano: 2026,
    pdfFileName: "test.pdf",
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 2,
    userId: 1,
    romaneio: "002",
    cliente: "CLIENTE B OBRAS",
    tipoPlaca: "OVAL - 9x12cm",
    quantidade: 50,
    mes: "JANEIRO",
    ano: 2026,
    pdfFileName: "test.pdf",
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 3,
    userId: 1,
    romaneio: "003",
    cliente: "CLIENTE A",
    tipoPlaca: "RET - 8x20cm",
    quantidade: 75,
    mes: "FEVEREIRO",
    ano: 2026,
    pdfFileName: "test.pdf",
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: 4,
    userId: 1,
    romaneio: "004",
    cliente: "CLIENTE C",
    tipoPlaca: "OVAL - 9x12cm",
    quantidade: 120,
    mes: "FEVEREIRO",
    ano: 2026,
    pdfFileName: "test.pdf",
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

describe("Analytics Functions", () => {
  describe("calcularKPIs", () => {
    it("deve calcular KPIs corretamente", () => {
      const kpis = calcularKPIs(mockData);

      expect(kpis.totalProducao).toBe(345); // 100 + 50 + 75 + 120
      expect(kpis.numeroPedidos).toBe(4); // 4 romaneios unicos
      expect(kpis.ticketMedio).toBe(86); // 345 / 4 = 86.25 arredondado
      expect(kpis.produtoEstrela).toBe("RET - 8x20cm"); // 100 + 75 = 175
    });

    it("deve retornar valores padrao para dados vazios", () => {
      const kpis = calcularKPIs([]);

      expect(kpis.totalProducao).toBe(0);
      expect(kpis.numeroPedidos).toBe(0);
      expect(kpis.ticketMedio).toBe(0);
      expect(kpis.produtoEstrela).toBe("N/A");
    });
  });

  describe("calcularMetricasAvancadas", () => {
    it("deve calcular mix, concentração, pico e variação mensal", () => {
      const metrics = calcularMetricasAvancadas(mockData);
      expect(metrics.totalClientes).toBe(3);
      expect(metrics.totalProdutos).toBe(2);
      expect(metrics.quantidadeClientesObras).toBe(1);
      expect(metrics.participacaoObras).toBe(14.5);
      expect(metrics.participacaoTop5Clientes).toBe(100);
      expect(metrics.mesPico).toBe("FEVEREIRO");
      expect(metrics.crescimentoUltimoMes).toBe(30);
    });

    it("deve lidar com dados vazios sem dividir por zero", () => {
      const metrics = calcularMetricasAvancadas([]);
      expect(metrics.totalClientes).toBe(0);
      expect(metrics.participacaoTop5Clientes).toBe(0);
      expect(metrics.crescimentoUltimoMes).toBeNull();
      expect(metrics.mesPico).toBe("N/A");
    });
  });

  describe("criarRanking", () => {
    it("deve criar ranking de clientes comuns sem OBRAS", () => {
      const ranking = criarRanking(mockData, false);

      expect(ranking.length).toBe(2); // CLIENTE A e CLIENTE C
      expect(ranking[0].nome).toBe("CLIENTE A");
      expect(ranking[0].quantidade).toBe(175); // 100 + 75
      expect(ranking[1].nome).toBe("CLIENTE C");
      expect(ranking[1].quantidade).toBe(120);
    });

    it("deve criar ranking de clientes de obras com OBRAS", () => {
      const ranking = criarRanking(mockData, true);

      expect(ranking.length).toBe(1); // Apenas CLIENTE B OBRAS
      expect(ranking[0].nome).toBe("CLIENTE B OBRAS");
      expect(ranking[0].quantidade).toBe(50);
    });

    it("deve retornar ranking vazio para filtro sem resultados", () => {
      const ranking = criarRanking([], false);
      expect(ranking.length).toBe(0);
    });
  });

  describe("obterTopProdutos", () => {
    it("deve retornar top N produtos", () => {
      const topProdutos = obterTopProdutos(mockData, 2);

      expect(topProdutos.length).toBe(2);
      expect(topProdutos[0].nome).toBe("RET - 8x20cm");
      expect(topProdutos[0].quantidade).toBe(175);
      expect(topProdutos[1].nome).toBe("OVAL - 9x12cm");
      expect(topProdutos[1].quantidade).toBe(170); // 50 + 120
    });

    it("deve retornar todos os produtos se N for maior que a quantidade", () => {
      const topProdutos = obterTopProdutos(mockData, 100);

      expect(topProdutos.length).toBe(2);
    });
  });

  describe("agruparPorMes", () => {
    it("deve agrupar dados por mes em ordem cronologica", () => {
      const agrupado = agruparPorMes(mockData);

      expect(agrupado.length).toBe(2);
      expect(agrupado[0].mes).toBe("JANEIRO");
      expect(agrupado[0].total).toBe(150); // 100 + 50
      expect(agrupado[1].mes).toBe("FEVEREIRO");
      expect(agrupado[1].total).toBe(195); // 75 + 120
    });
  });

  describe("agruparPorMesOrdenado", () => {
    it("deve agrupar dados por mes ordenado por quantidade", () => {
      const agrupado = agruparPorMesOrdenado(mockData);

      expect(agrupado.length).toBe(2);
      expect(agrupado[0].mes).toBe("FEVEREIRO");
      expect(agrupado[0].total).toBe(195);
      expect(agrupado[1].mes).toBe("JANEIRO");
      expect(agrupado[1].total).toBe(150);
    });
  });

  describe("formatarTabelaProducao", () => {
    it("deve formatar dados para tabela de producao", () => {
      const tabela = formatarTabelaProducao(mockData);

      expect(tabela.length).toBe(3); // 3 clientes
      expect(tabela[0].cliente).toBe("CLIENTE A");
      expect(tabela[0].total).toBe(175);
      expect(tabela[0].itens.length).toBe(1); // mesmo modelo consolidado
      expect(tabela[0].itens[0].quantidade).toBe(175);
    });
  });
});
