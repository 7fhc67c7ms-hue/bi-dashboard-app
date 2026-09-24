import type { ProductionData } from "../drizzle/schema";

export interface KPIs {
  totalProducao: number;
  numeroPedidos: number;
  ticketMedio: number;
  produtoEstrela: string;
}

export interface ClienteRanking {
  posicao: number;
  nome: string;
  quantidade: number;
}

export interface ProdutoRanking {
  nome: string;
  quantidade: number;
}

export interface ComparacaoMensal {
  mes: string;
  total: number;
}

/**
 * Agrupa dados de produção por cliente
 */
export function agruparPorCliente(dados: ProductionData[]): Record<string, ProductionData[]> {
  return dados.reduce(
    (acc, item) => {
      if (!acc[item.cliente]) {
        acc[item.cliente] = [];
      }
      acc[item.cliente].push(item);
      return acc;
    },
    {} as Record<string, ProductionData[]>
  );
}

/**
 * Calcula KPIs a partir dos dados de produção
 */
export function calcularKPIs(dados: ProductionData[]): KPIs {
  const totalProducao = dados.reduce((sum, item) => sum + item.quantidade, 0);
  const romaneiosUnicos = new Set(dados.map((item) => item.romaneio).filter(Boolean));
  const numeroPedidos = romaneiosUnicos.size;
  const ticketMedio = numeroPedidos > 0 ? Math.round(totalProducao / numeroPedidos) : 0;

  // Encontra o produto mais vendido
  const produtosPorTipo: Record<string, number> = {};
  dados.forEach((item) => {
    produtosPorTipo[item.tipoPlaca] = (produtosPorTipo[item.tipoPlaca] || 0) + item.quantidade;
  });

  const produtoEstrela = Object.entries(produtosPorTipo).sort(([, a], [, b]) => b - a)[0]?.[0] || "N/A";

  return {
    totalProducao,
    numeroPedidos,
    ticketMedio,
    produtoEstrela,
  };
}

/**
 * Cria ranking de clientes (comuns ou obras)
 */
export function criarRanking(dados: ProductionData[], filtroObras: boolean): ClienteRanking[] {
  const clientesAgrupados = agruparPorCliente(dados);

  const ranking = Object.entries(clientesAgrupados)
    .filter(([nome]) => {
      const isObras = nome.toUpperCase().includes("OBRAS");
      return filtroObras ? isObras : !isObras;
    })
    .map(([nome, items]) => ({
      nome,
      quantidade: items.reduce((sum, item) => sum + item.quantidade, 0),
    }))
    .sort((a, b) => b.quantidade - a.quantidade)
    .map((item, index) => ({
      posicao: index + 1,
      nome: item.nome,
      quantidade: item.quantidade,
    }));

  return ranking;
}

/**
 * Obtém top N produtos mais vendidos
 */
export function obterTopProdutos(dados: ProductionData[], n: number = 10): ProdutoRanking[] {
  const produtosPorTipo: Record<string, number> = {};

  dados.forEach((item) => {
    produtosPorTipo[item.tipoPlaca] = (produtosPorTipo[item.tipoPlaca] || 0) + item.quantidade;
  });

  return Object.entries(produtosPorTipo)
    .map(([nome, quantidade]) => ({ nome, quantidade }))
    .sort((a, b) => b.quantidade - a.quantidade)
    .slice(0, n);
}

/**
 * Agrupa dados por mês para comparação
 */
export function agruparPorMes(dados: ProductionData[]): ComparacaoMensal[] {
  const mesesOrdenados = [
    "JANEIRO",
    "FEVEREIRO",
    "MARÇO",
    "ABRIL",
    "MAIO",
    "JUNHO",
    "JULHO",
    "AGOSTO",
    "SETEMBRO",
    "OUTUBRO",
    "NOVEMBRO",
    "DEZEMBRO",
  ];

  const porMes: Record<string, number> = {};

  dados.forEach((item) => {
    porMes[item.mes] = (porMes[item.mes] || 0) + item.quantidade;
  });

  const comparacao = Object.entries(porMes)
    .map(([mes, total]) => ({ mes, total }))
    .sort((a, b) => mesesOrdenados.indexOf(a.mes) - mesesOrdenados.indexOf(b.mes));

  return comparacao;
}

/**
 * Agrupa dados por mês ordenado por quantidade (maior para menor)
 */
export function agruparPorMesOrdenado(dados: ProductionData[]): ComparacaoMensal[] {
  const porMes: Record<string, number> = {};

  dados.forEach((item) => {
    porMes[item.mes] = (porMes[item.mes] || 0) + item.quantidade;
  });

  return Object.entries(porMes)
    .map(([mes, total]) => ({ mes, total }))
    .sort((a, b) => b.total - a.total);
}

/**
 * Formata dados de produção para exibição em tabela
 */
export interface TabelaProducao {
  cliente: string;
  itens: Array<{
    tipoPlaca: string;
    quantidade: number;
  }>;
  total: number;
}

export function formatarTabelaProducao(dados: ProductionData[]): TabelaProducao[] {
  const clientesAgrupados = agruparPorCliente(dados);

  return Object.entries(clientesAgrupados)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([cliente, items]) => {
      const porModelo = new Map<string, number>();
      items.forEach((item) => porModelo.set(item.tipoPlaca, (porModelo.get(item.tipoPlaca) ?? 0) + item.quantidade));
      return {
        cliente,
        itens: Array.from(porModelo.entries())
          .map(([tipoPlaca, quantidade]) => ({ tipoPlaca, quantidade }))
          .sort((a, b) => a.tipoPlaca.localeCompare(b.tipoPlaca)),
        total: items.reduce((sum, item) => sum + item.quantidade, 0),
      };
    });
}

export interface AdvancedMetrics {
  totalClientes: number;
  totalProdutos: number;
  quantidadeClientesObras: number;
  participacaoObras: number;
  participacaoTop5Clientes: number;
  mesPico: string;
  crescimentoUltimoMes: number | null;
}

export function calcularMetricasAvancadas(dados: ProductionData[]): AdvancedMetrics {
  const total = dados.reduce((sum, item) => sum + item.quantidade, 0);
  const clientes = agruparPorCliente(dados);
  const porMes = agruparPorMes(dados);
  const ordenados = Object.values(clientes)
    .map((items) => items.reduce((sum, item) => sum + item.quantidade, 0))
    .sort((a, b) => b - a);
  const obrasTotal = dados
    .filter((item) => item.cliente.toUpperCase().includes("OBRAS"))
    .reduce((sum, item) => sum + item.quantidade, 0);
  const lastTwo = porMes.slice(-2);
  const crescimentoUltimoMes = lastTwo.length === 2 && lastTwo[0].total > 0
    ? Math.round(((lastTwo[1].total - lastTwo[0].total) / lastTwo[0].total) * 1000) / 10
    : null;

  return {
    totalClientes: Object.keys(clientes).length,
    totalProdutos: new Set(dados.map((item) => item.tipoPlaca)).size,
    quantidadeClientesObras: Object.keys(clientes).filter((nome) => nome.toUpperCase().includes("OBRAS")).length,
    participacaoObras: total > 0 ? Math.round((obrasTotal / total) * 1000) / 10 : 0,
    participacaoTop5Clientes: total > 0 ? Math.round((ordenados.slice(0, 5).reduce((sum, item) => sum + item, 0) / total) * 1000) / 10 : 0,
    mesPico: porMes.slice().sort((a, b) => b.total - a.total)[0]?.mes || "N/A",
    crescimentoUltimoMes,
  };
}

export interface ModeloPorMes {
  mes: string;
  tipoPlaca: string;
  quantidade: number;
  participacaoMes: number;
}

export interface MatrizModeloMes {
  meses: string[];
  linhas: Array<{
    tipoPlaca: string;
    valores: Record<string, number>;
    total: number;
  }>;
}

export interface ResumoMensal {
  mes: string;
  total: number;
  numeroPedidos: number;
  modelosAtivos: number;
  modeloEstrela: string;
  participacaoModeloEstrela: number;
  variacaoPercentual: number | null;
}

export interface AnaliseMixModelo {
  tipoPlaca: string;
  total: number;
  participacao: number;
  mesesAtivos: number;
  mediaMensal: number;
  mesPico: string;
  quantidadeMesPico: number;
}

export interface ComparacaoMeses {
  meses: string[];
  linhas: Array<{
    tipoPlaca: string;
    valores: Record<string, number>;
    total: number;
    diferencaPrimeiroUltimo: number;
    variacaoPercentual: number | null;
  }>;
  totais: Array<{
    mes: string;
    total: number;
    variacaoPercentual: number | null;
  }>;
}

function ordemDoMes(mes: string): number {
  const index = MESES.indexOf(mes.toUpperCase());
  return index === -1 ? MESES.length : index;
}

function ordenarMeses(meses: Iterable<string>): string[] {
  return Array.from(new Set(meses)).sort((a, b) => ordemDoMes(a) - ordemDoMes(b) || a.localeCompare(b));
}

function arredondarPercentual(valor: number): number {
  return Math.round(valor * 10) / 10;
}

const MESES = [
  "JANEIRO",
  "FEVEREIRO",
  "MARÇO",
  "ABRIL",
  "MAIO",
  "JUNHO",
  "JULHO",
  "AGOSTO",
  "SETEMBRO",
  "OUTUBRO",
  "NOVEMBRO",
  "DEZEMBRO",
];

function quantidadePorModeloEMes(dados: ProductionData[]): Map<string, Map<string, number>> {
  const resultado = new Map<string, Map<string, number>>();
  dados.forEach((item) => {
    const porMes = resultado.get(item.tipoPlaca) ?? new Map<string, number>();
    porMes.set(item.mes, (porMes.get(item.mes) ?? 0) + item.quantidade);
    resultado.set(item.tipoPlaca, porMes);
  });
  return resultado;
}

/** Retorna cada modelo produzido em cada mês, com a participação no mês. */
export function obterModelosPorMes(dados: ProductionData[]): ModeloPorMes[] {
  const totaisPorMes = new Map<string, number>();
  dados.forEach((item) => totaisPorMes.set(item.mes, (totaisPorMes.get(item.mes) ?? 0) + item.quantidade));

  const valores: ModeloPorMes[] = [];
  quantidadePorModeloEMes(dados).forEach((porMes, tipoPlaca) => {
    porMes.forEach((quantidade, mes) => {
      const totalMes = totaisPorMes.get(mes) ?? 0;
      valores.push({
        mes,
        tipoPlaca,
        quantidade,
        participacaoMes: totalMes > 0 ? arredondarPercentual((quantidade / totalMes) * 100) : 0,
      });
    });
  });

  return valores.sort((a, b) => ordemDoMes(a.mes) - ordemDoMes(b.mes) || a.mes.localeCompare(b.mes) || b.quantidade - a.quantidade || a.tipoPlaca.localeCompare(b.tipoPlaca));
}

/** Cria a matriz completa de modelos (linhas) por mês (colunas). */
export function criarMatrizModeloMes(dados: ProductionData[]): MatrizModeloMes {
  const porModelo = quantidadePorModeloEMes(dados);
  const meses = ordenarMeses(dados.map((item) => item.mes));
  const linhas = Array.from(porModelo.entries())
    .map(([tipoPlaca, porMes]) => ({
      tipoPlaca,
      valores: Object.fromEntries(meses.map((mes) => [mes, porMes.get(mes) ?? 0])),
      total: Array.from(porMes.values()).reduce((sum, quantidade) => sum + quantidade, 0),
    }))
    .sort((a, b) => b.total - a.total || a.tipoPlaca.localeCompare(b.tipoPlaca));
  return { meses, linhas };
}

/** Resume volume, pedidos, modelos ativos e variação para cada mês. */
export function calcularResumoMensal(dados: ProductionData[]): ResumoMensal[] {
  const meses = ordenarMeses(dados.map((item) => item.mes));
  const resumo: ResumoMensal[] = [];
  meses.forEach((mes, index) => {
    const itens = dados.filter((item) => item.mes === mes);
    const total = itens.reduce((sum, item) => sum + item.quantidade, 0);
    const porModelo = new Map<string, number>();
    itens.forEach((item) => porModelo.set(item.tipoPlaca, (porModelo.get(item.tipoPlaca) ?? 0) + item.quantidade));
    const modeloEstrela = Array.from(porModelo.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
    const anterior = index > 0 ? resumo[index - 1]?.total ?? 0 : 0;
    resumo.push({
      mes,
      total,
      numeroPedidos: new Set(itens.map((item) => item.romaneio).filter(Boolean)).size,
      modelosAtivos: porModelo.size,
      modeloEstrela: modeloEstrela?.[0] ?? "N/A",
      participacaoModeloEstrela: total > 0 && modeloEstrela ? arredondarPercentual((modeloEstrela[1] / total) * 100) : 0,
      variacaoPercentual: index > 0 && anterior > 0 ? arredondarPercentual(((total - anterior) / anterior) * 100) : null,
    });
  });
  return resumo;
}

/** Consolida o mix de modelos no período e evidencia concentração e recorrência mensal. */
export function analisarMixModelos(dados: ProductionData[]): AnaliseMixModelo[] {
  const totalGeral = dados.reduce((sum, item) => sum + item.quantidade, 0);
  const matriz = criarMatrizModeloMes(dados);
  return matriz.linhas.map((linha) => {
    const mesesComProducao = matriz.meses.filter((mes) => linha.valores[mes] > 0);
    const pico = mesesComProducao.slice().sort((a, b) => linha.valores[b] - linha.valores[a] || ordemDoMes(a) - ordemDoMes(b))[0];
    return {
      tipoPlaca: linha.tipoPlaca,
      total: linha.total,
      participacao: totalGeral > 0 ? arredondarPercentual((linha.total / totalGeral) * 100) : 0,
      mesesAtivos: mesesComProducao.length,
      mediaMensal: mesesComProducao.length > 0 ? Math.round((linha.total / mesesComProducao.length) * 10) / 10 : 0,
      mesPico: pico ?? "N/A",
      quantidadeMesPico: pico ? linha.valores[pico] : 0,
    };
  });
}

/** Compara dois ou mais meses usando a mesma matriz de modelos do dashboard. */
export function compararMeses(dados: ProductionData[], mesesSelecionados?: string[]): ComparacaoMeses {
  const mesesDisponiveis = ordenarMeses(dados.map((item) => item.mes));
  const meses = ordenarMeses(mesesSelecionados?.filter((mes) => mesesDisponiveis.includes(mes)) ?? mesesDisponiveis);
  const matriz = criarMatrizModeloMes(dados);
  const linhas = matriz.linhas.map((linha) => {
    const valores = Object.fromEntries(meses.map((mes) => [mes, linha.valores[mes] ?? 0]));
    const primeiro = valores[meses[0]] ?? 0;
    const ultimo = valores[meses[meses.length - 1]] ?? 0;
    return {
      tipoPlaca: linha.tipoPlaca,
      valores,
      total: Object.values(valores).reduce((sum, quantidade) => sum + quantidade, 0),
      diferencaPrimeiroUltimo: ultimo - primeiro,
      variacaoPercentual: meses.length > 1 && primeiro > 0 ? arredondarPercentual(((ultimo - primeiro) / primeiro) * 100) : null,
    };
  });
  const totaisPorMes = new Map(calcularResumoMensal(dados).map((item) => [item.mes, item.total]));
  const totais = meses.map((mes, index) => {
    const anterior = index > 0 ? totaisPorMes.get(meses[index - 1]) ?? 0 : 0;
    const total = totaisPorMes.get(mes) ?? 0;
    return { mes, total, variacaoPercentual: index > 0 && anterior > 0 ? arredondarPercentual(((total - anterior) / anterior) * 100) : null };
  });
  return { meses, linhas, totais };
}
