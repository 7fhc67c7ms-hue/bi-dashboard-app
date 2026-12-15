import type { DeceasedProductionRecord, ProductionData, ProductionRomaneio } from "../drizzle/schema";

export const DEFAULT_DEADLINE_DAYS = 30;
export const NEAR_DEADLINE_DAYS = 3;
const DAY_MS = 24 * 60 * 60 * 1000;
const MONTHS = ["JANEIRO", "FEVEREIRO", "MARÇO", "ABRIL", "MAIO", "JUNHO", "JULHO", "AGOSTO", "SETEMBRO", "OUTUBRO", "NOVEMBRO", "DEZEMBRO"];

type DateLike = Date | string | null | undefined;
export type ShipmentFilters = {
  mes?: string;
  ano?: number;
  dataInicio?: string;
  dataFim?: string;
};
export type DeadlineFilters = ShipmentFilters & {
  busca?: string;
  situacao?: DeadlineSituation | "TODOS";
};
export type DeadlineSituation = "ENVIADO" | "ATRASADO" | "PROXIMO_VENCIMENTO" | "AGUARDANDO_ENVIO" | "SEM_DATA_CADASTRO";

type AnalysableManifest = {
  id: number | string;
  numero: string;
  clienteDestinatario: string;
  periodoMes: string | null;
  periodoAno: number | null;
  dataEnvio: Date | null;
  status: "identificado" | "conferencia";
  isLegacy: boolean;
};

type ShipmentRow = {
  manifest: AnalysableManifest;
  records: DeceasedProductionRecord[];
  totalPlacas: number;
};

const asDate = (value: DateLike): Date | null => {
  if (!value) return null;
  const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

export function isoDate(value: DateLike): string | null {
  return asDate(value)?.toISOString() ?? null;
}

function normalizeText(value: string): string {
  return value.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
}

function monthIndex(month: string | null | undefined): number {
  if (!month) return -1;
  return MONTHS.indexOf(month.toUpperCase());
}

function periodKey(ano: number | null, mes: string | null): number {
  return ano === null ? Number.NEGATIVE_INFINITY : ano * 12 + Math.max(0, monthIndex(mes));
}

export function differenceInCalendarDays(start: DateLike, end: DateLike): number | null {
  const first = asDate(start);
  const second = asDate(end);
  if (!first || !second) return null;
  const firstUtc = Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), first.getUTCDate());
  const secondUtc = Date.UTC(second.getUTCFullYear(), second.getUTCMonth(), second.getUTCDate());
  return Math.round((secondUtc - firstUtc) / DAY_MS);
}

export function addCalendarDays(start: DateLike, days: number): Date | null {
  const date = asDate(start);
  if (!date) return null;
  const result = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

export function calculateProductionDays(dataCadastro: DateLike, dataEnvio: DateLike): number | null {
  const result = differenceInCalendarDays(dataCadastro, dataEnvio);
  return result === null ? null : Math.max(0, result);
}

function matchesShipmentFilter(manifest: AnalysableManifest, filters: ShipmentFilters): boolean {
  const manifestDate = manifest.dataEnvio;
  const from = asDate(filters.dataInicio);
  const to = asDate(filters.dataFim);
  if (from || to) {
    if (!manifestDate) return false;
    const dateValue = manifestDate.getTime();
    if (from && dateValue < from.getTime()) return false;
    if (to) {
      const end = new Date(to.getTime());
      end.setUTCHours(23, 59, 59, 999);
      if (dateValue > end.getTime()) return false;
    }
  }
  if (filters.ano !== undefined && manifest.periodoAno !== filters.ano && manifestDate?.getUTCFullYear() !== filters.ano) return false;
  if (filters.mes && manifest.periodoMes !== filters.mes && monthIndex(manifestDate ? MONTHS[manifestDate.getUTCMonth()] : null) !== monthIndex(filters.mes)) return false;
  return true;
}

function createVirtualManifests(production: ProductionData[], actual: ProductionRomaneio[]): AnalysableManifest[] {
  const actualKeys = new Set(actual.map(item => [item.numero, item.clienteDestinatario, item.periodoAno ?? "", item.periodoMes ?? ""].join("|")));
  const grouped = new Map<string, ProductionData[]>();
  for (const row of production) {
    if (!row.romaneio) continue;
    const key = [row.romaneio, row.cliente, row.ano, row.mes].join("|");
    const rows = grouped.get(key) ?? [];
    rows.push(row);
    grouped.set(key, rows);
  }
  return Array.from(grouped.entries())
    .filter(([key]) => !actualKeys.has(key))
    .map(([key, rows]) => {
      const [numero, cliente, ano, mes] = key.split("|");
      return {
        id: `legacy-${key}`,
        numero,
        clienteDestinatario: cliente,
        periodoAno: Number(ano),
        periodoMes: mes,
        dataEnvio: null,
        status: "identificado" as const,
        isLegacy: true,
      };
    });
}

function sortManifests(left: AnalysableManifest, right: AnalysableManifest): number {
  const leftDate = left.dataEnvio?.getTime() ?? Number.NEGATIVE_INFINITY;
  const rightDate = right.dataEnvio?.getTime() ?? Number.NEGATIVE_INFINITY;
  return rightDate - leftDate || periodKey(right.periodoAno, right.periodoMes) - periodKey(left.periodoAno, left.periodoMes) || String(right.id).localeCompare(String(left.id));
}

function manifestRows(
  cliente: string,
  manifests: ProductionRomaneio[],
  records: DeceasedProductionRecord[],
  production: ProductionData[],
  filters: ShipmentFilters,
): ShipmentRow[] {
  const actual = manifests.map(item => ({
    id: item.id,
    numero: item.numero,
    clienteDestinatario: item.clienteDestinatario,
    periodoMes: item.periodoMes ?? null,
    periodoAno: item.periodoAno ?? null,
    dataEnvio: asDate(item.dataEnvio),
    status: item.status,
    isLegacy: false,
  } satisfies AnalysableManifest));
  const virtual = createVirtualManifests(production, manifests);
  const all = [...actual, ...virtual]
    .filter(item => item.clienteDestinatario === cliente && matchesShipmentFilter(item, filters))
    .sort(sortManifests);
  return all.map(manifest => {
    const linkedRecords = typeof manifest.id === "number" ? records.filter(record => record.romaneioId === manifest.id) : [];
    const productionRows = production.filter(row =>
      row.romaneio === manifest.numero && row.cliente === cliente &&
      (manifest.periodoAno === null || row.ano === manifest.periodoAno) &&
      (manifest.periodoMes === null || row.mes === manifest.periodoMes)
    );
    const totalPlacas = productionRows.length
      ? productionRows.reduce((sum, row) => sum + row.quantidade, 0)
      : linkedRecords.reduce((sum, record) => sum + record.quantidadePlacas, 0);
    return { manifest, records: linkedRecords, totalPlacas };
  });
}

function averageProductionDays(records: DeceasedProductionRecord[]): number | null {
  const values = records
    .map(record => calculateProductionDays(record.dataCadastro, record.dataEnvio))
    .filter((value): value is number => value !== null);
  return values.length ? Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10 : null;
}

function toDeceasedView(record: DeceasedProductionRecord, manifest: AnalysableManifest) {
  return {
    id: record.id,
    nomeFalecido: record.nomeFalecido,
    cliente: record.clienteProducao ?? manifest.clienteDestinatario,
    tipoPlaca: record.tipoPlaca,
    medidaPlaca: record.medidaPlaca,
    dataCadastro: isoDate(record.dataCadastro),
    dataEnvio: isoDate(record.dataEnvio ?? manifest.dataEnvio),
    tempoProducaoDias: calculateProductionDays(record.dataCadastro, record.dataEnvio ?? manifest.dataEnvio),
    prazoDias: record.prazoDias,
    quantidadePlacas: record.quantidadePlacas,
    vinculoStatus: record.vinculoStatus,
    divergenciaCliente: Boolean(record.divergenciaCliente),
  };
}

export function analisarDesempenhoCliente(input: {
  cliente: string;
  manifests: ProductionRomaneio[];
  records: DeceasedProductionRecord[];
  production: ProductionData[];
  filtros?: ShipmentFilters;
}) {
  const filtros = input.filtros ?? {};
  const rows = manifestRows(input.cliente, input.manifests, input.records, input.production, filtros);
  const latest = rows[0] ?? null;
  const historico = rows.map(row => ({
    numero: row.manifest.numero,
    dataEnvio: isoDate(row.manifest.dataEnvio),
    periodoMes: row.manifest.periodoMes,
    periodoAno: row.manifest.periodoAno,
    cliente: row.manifest.clienteDestinatario,
    quantidadePlacas: row.totalPlacas,
    quantidadeFalecidos: row.records.length,
    tempoMedioProducaoDias: averageProductionDays(row.records),
    dadosIndividuaisDisponiveis: row.records.length > 0,
    status: row.manifest.status,
    legado: row.manifest.isLegacy,
  }));
  const dataEnvioLatest = latest ? isoDate(latest.manifest.dataEnvio) : null;
  return {
    cliente: input.cliente,
    ultimoEnvio: latest ? {
      numero: latest.manifest.numero,
      dataEnvio: dataEnvioLatest,
      periodoMes: latest.manifest.periodoMes,
      periodoAno: latest.manifest.periodoAno,
      quantidadePlacas: latest.totalPlacas,
      quantidadeFalecidos: latest.records.length,
      tempoMedioProducaoDias: averageProductionDays(latest.records),
      falecidos: latest.records.map(record => toDeceasedView(record, latest.manifest)),
      dadosIndividuaisDisponiveis: latest.records.length > 0,
      status: latest.manifest.status,
      legado: latest.manifest.isLegacy,
    } : null,
    historico,
    totalPlacasPeriodo: rows.reduce((sum, row) => sum + row.totalPlacas, 0),
    totalRomaneiosPeriodo: rows.length,
    filtrosAplicados: filtros,
    avisoDadosLegados: rows.some(row => row.manifest.isLegacy && row.records.length === 0)
      ? "Existem romaneios importados antes do rastreamento individual; o sistema preserva os totais, mas não inventa nomes ou datas de falecidos ausentes."
      : null,
  };
}

function situationFor(record: DeceasedProductionRecord, now: Date): DeadlineSituation {
  const sentAt = asDate(record.dataEnvio);
  const registeredAt = asDate(record.dataCadastro);
  if (!registeredAt) return "SEM_DATA_CADASTRO";
  if (sentAt) return "ENVIADO";
  const deadline = addCalendarDays(registeredAt, record.prazoDias || DEFAULT_DEADLINE_DAYS);
  if (!deadline) return "SEM_DATA_CADASTRO";
  const remaining = differenceInCalendarDays(now, deadline) ?? 0;
  if (remaining < 0) return "ATRASADO";
  if (remaining <= NEAR_DEADLINE_DAYS) return "PROXIMO_VENCIMENTO";
  return "AGUARDANDO_ENVIO";
}

function deadlineOrder(situation: DeadlineSituation): number {
  return { ATRASADO: 0, PROXIMO_VENCIMENTO: 1, AGUARDANDO_ENVIO: 2, SEM_DATA_CADASTRO: 3, ENVIADO: 4 }[situation];
}

export function analisarPrazosIndividuais(input: {
  records: DeceasedProductionRecord[];
  manifests: ProductionRomaneio[];
  filtros?: DeadlineFilters;
  now?: Date;
}) {
  const filtros = input.filtros ?? {};
  const now = input.now ?? new Date();
  const manifests = new Map(input.manifests.map(manifest => [manifest.id, manifest]));
  const normalizedSearch = normalizeText(filtros.busca ?? "");
  const rows = input.records.map(record => {
    const manifest = record.romaneioId === null ? undefined : manifests.get(record.romaneioId);
    const sentAt = asDate(record.dataEnvio ?? manifest?.dataEnvio);
    const registeredAt = asDate(record.dataCadastro);
    const prazoDias = record.prazoDias || DEFAULT_DEADLINE_DAYS;
    const deadline = addCalendarDays(registeredAt, prazoDias);
    const situacao = situationFor({ ...record, dataEnvio: sentAt }, now);
    const cliente = record.clienteProducao ?? manifest?.clienteDestinatario ?? "Cliente não identificado";
    const daysElapsed = registeredAt ? differenceInCalendarDays(registeredAt, sentAt ?? now) : null;
    const daysRemaining = deadline && !sentAt ? differenceInCalendarDays(now, deadline) : null;
    return {
      id: record.id,
      nomeFalecido: record.nomeFalecido,
      cliente,
      dataCadastro: isoDate(registeredAt),
      prazoDias,
      dataLimite: isoDate(deadline ?? record.dataLimite),
      diasTranscorridos: daysElapsed,
      diasRestantes: daysRemaining,
      dataEnvio: isoDate(sentAt),
      numeroRomaneio: manifest?.numero ?? null,
      situacao,
      tipoPlaca: record.tipoPlaca,
      medidaPlaca: record.medidaPlaca,
      vinculoStatus: record.vinculoStatus,
      divergenciaCliente: Boolean(record.divergenciaCliente),
    };
  }).filter(row => {
    if (normalizedSearch && !normalizeText(`${row.nomeFalecido} ${row.cliente}`).includes(normalizedSearch)) return false;
    if (filtros.situacao && filtros.situacao !== "TODOS" && row.situacao !== filtros.situacao) return false;
    if (filtros.ano !== undefined && new Date(row.dataCadastro ?? row.dataEnvio ?? "").getUTCFullYear() !== filtros.ano) return false;
    if (filtros.mes) {
      const date = row.dataCadastro ? new Date(row.dataCadastro) : row.dataEnvio ? new Date(row.dataEnvio) : null;
      if (!date || MONTHS[date.getUTCMonth()] !== filtros.mes) return false;
    }
    if (filtros.dataInicio || filtros.dataFim) {
      const date = row.dataCadastro ? new Date(row.dataCadastro) : null;
      const from = asDate(filtros.dataInicio);
      const to = asDate(filtros.dataFim);
      if (!date || (from && date < from) || (to && date > new Date(Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), to.getUTCDate(), 23, 59, 59)))) return false;
    }
    return true;
  }).sort((left, right) => deadlineOrder(left.situacao) - deadlineOrder(right.situacao) || (left.dataLimite ?? "9999").localeCompare(right.dataLimite ?? "9999") || left.nomeFalecido.localeCompare(right.nomeFalecido));

  return {
    registros: rows,
    resumo: {
      total: rows.length,
      enviados: rows.filter(row => row.situacao === "ENVIADO").length,
      atrasados: rows.filter(row => row.situacao === "ATRASADO").length,
      proximosVencimento: rows.filter(row => row.situacao === "PROXIMO_VENCIMENTO").length,
      aguardandoEnvio: rows.filter(row => row.situacao === "AGUARDANDO_ENVIO").length,
      divergencias: rows.filter(row => row.divergenciaCliente || row.vinculoStatus === "conferencia").length,
    },
    filtrosAplicados: filtros,
  };
}

export function organizarRomaneios(rows: Array<{
  romaneio?: string;
  cliente: string;
  clienteDestinatario?: string;
  dataEnvio?: string;
  mes: string;
  ano?: number;
  nomeFalecido?: string;
}>) {
  const byManifest = new Map<string, { numero: string; cliente: string; dataEnvio?: string; falecidos: string[] }>();
  for (const row of rows) {
    if (!row.romaneio) continue;
    const cliente = row.clienteDestinatario || row.cliente;
    const key = `${row.romaneio}|${cliente}`;
    const existing = byManifest.get(key) ?? { numero: row.romaneio, cliente, dataEnvio: row.dataEnvio, falecidos: [] };
    if (row.nomeFalecido && !existing.falecidos.includes(row.nomeFalecido)) existing.falecidos.push(row.nomeFalecido);
    if (!existing.dataEnvio && row.dataEnvio) existing.dataEnvio = row.dataEnvio;
    byManifest.set(key, existing);
  }
  return Array.from(byManifest.values());
}
