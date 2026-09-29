import type { ProductionData, StockMovement } from "../drizzle/schema";

export interface StockRecommendation {
  tipoPlaca: string;
  producaoTotal: number;
  mesesComProducao: number;
  consumoMedioMensal: number;
  estoqueAtual: number;
  entradas: number;
  saidas: number;
  estoqueRecomendado: number;
  necessidadeReposicao: number;
  status: "OK" | "REPOR";
}

export interface StockAnalysis {
  coberturaMeses: number;
  totalEntradas: number;
  totalSaidas: number;
  saldoTotal: number;
  itens: StockRecommendation[];
}

/**
 * Recomenda estoque para cobrir N meses da média mensal dos romaneios anexados.
 * Movimentos de estoque são independentes da produção e nunca alteram os dados
 * importados; a produção serve apenas como histórico de consumo/recomendação.
 */
export function analisarEstoque(
  producao: ProductionData[],
  movimentos: StockMovement[],
  coberturaMeses = 1,
): StockAnalysis {
  const cobertura = Math.max(1, Math.min(24, Math.round(coberturaMeses)));
  const porTipo = new Map<string, { total: number; periodos: Set<string> }>();
  producao.forEach(item => {
    const entry = porTipo.get(item.tipoPlaca) ?? { total: 0, periodos: new Set<string>() };
    entry.total += item.quantidade;
    entry.periodos.add(`${item.ano}-${item.mes}`);
    porTipo.set(item.tipoPlaca, entry);
  });
  const movimentosPorTipo = new Map<string, { entradas: number; saidas: number }>();
  movimentos.forEach(item => {
    const entry = movimentosPorTipo.get(item.tipoPlaca) ?? { entradas: 0, saidas: 0 };
    if (item.movimento === "entrada") entry.entradas += item.quantidade;
    else entry.saidas += item.quantidade;
    movimentosPorTipo.set(item.tipoPlaca, entry);
  });
  const tipos = Array.from(new Set([...Array.from(porTipo.keys()), ...Array.from(movimentosPorTipo.keys())])).sort((a, b) => a.localeCompare(b));
  const itens = tipos.map(tipoPlaca => {
    const historico = porTipo.get(tipoPlaca) ?? { total: 0, periodos: new Set<string>() };
    const movimentosDoTipo = movimentosPorTipo.get(tipoPlaca) ?? { entradas: 0, saidas: 0 };
    const consumoMedioMensal = historico.periodos.size ? historico.total / historico.periodos.size : 0;
    const estoqueRecomendado = Math.ceil(consumoMedioMensal * cobertura);
    const estoqueAtual = movimentosDoTipo.entradas - movimentosDoTipo.saidas;
    const necessidadeReposicao = Math.max(0, estoqueRecomendado - estoqueAtual);
    return {
      tipoPlaca,
      producaoTotal: historico.total,
      mesesComProducao: historico.periodos.size,
      consumoMedioMensal,
      estoqueAtual,
      entradas: movimentosDoTipo.entradas,
      saidas: movimentosDoTipo.saidas,
      estoqueRecomendado,
      necessidadeReposicao,
      status: necessidadeReposicao > 0 ? "REPOR" : "OK",
    } satisfies StockRecommendation;
  });
  return {
    coberturaMeses: cobertura,
    totalEntradas: itens.reduce((total, item) => total + item.entradas, 0),
    totalSaidas: itens.reduce((total, item) => total + item.saidas, 0),
    saldoTotal: itens.reduce((total, item) => total + item.estoqueAtual, 0),
    itens,
  };
}
