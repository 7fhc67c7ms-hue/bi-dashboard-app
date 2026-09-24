import { ProductionData } from "../drizzle/schema";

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
