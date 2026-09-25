import type { ProductionData } from "../drizzle/schema";
import type {
  AvailablePeriod,
  ClientAnalysis,
  ClientPeriodChange,
  ExecutiveMetrics,
  MonthlyProductionPoint,
  PeriodComparison,
  PeriodSelection,
  PeriodSummary,
  TypeAnalysis,
  TypePeriodChange,
  VolumeEntity,
} from "@shared/analytics";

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
export function agruparPorCliente(
  dados: ProductionData[]
): Record<string, ProductionData[]> {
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
  const romaneiosUnicos = new Set(
    dados.map(item => item.romaneio).filter(Boolean)
  );
  const numeroPedidos = romaneiosUnicos.size;
  const ticketMedio =
    numeroPedidos > 0 ? Math.round(totalProducao / numeroPedidos) : 0;

  // Encontra o produto mais vendido
  const produtosPorTipo: Record<string, number> = {};
  dados.forEach(item => {
    produtosPorTipo[item.tipoPlaca] =
      (produtosPorTipo[item.tipoPlaca] || 0) + item.quantidade;
  });

  const produtoEstrela =
    Object.entries(produtosPorTipo).sort(([, a], [, b]) => b - a)[0]?.[0] ||
    "N/A";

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
export function criarRanking(
  dados: ProductionData[],
  filtroObras: boolean
): ClienteRanking[] {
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
export function obterTopProdutos(
  dados: ProductionData[],
  n: number = 10
): ProdutoRanking[] {
  const produtosPorTipo: Record<string, number> = {};

  dados.forEach(item => {
    produtosPorTipo[item.tipoPlaca] =
      (produtosPorTipo[item.tipoPlaca] || 0) + item.quantidade;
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

  dados.forEach(item => {
    porMes[item.mes] = (porMes[item.mes] || 0) + item.quantidade;
  });

  const comparacao = Object.entries(porMes)
    .map(([mes, total]) => ({ mes, total }))
    .sort(
      (a, b) => mesesOrdenados.indexOf(a.mes) - mesesOrdenados.indexOf(b.mes)
    );

  return comparacao;
}

/**
 * Agrupa dados por mês ordenado por quantidade (maior para menor)
 */
export function agruparPorMesOrdenado(
  dados: ProductionData[]
): ComparacaoMensal[] {
  const porMes: Record<string, number> = {};

  dados.forEach(item => {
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

export function formatarTabelaProducao(
  dados: ProductionData[]
): TabelaProducao[] {
  const clientesAgrupados = agruparPorCliente(dados);

  return Object.entries(clientesAgrupados)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([cliente, items]) => {
      const porModelo = new Map<string, number>();
      items.forEach(item =>
        porModelo.set(
          item.tipoPlaca,
          (porModelo.get(item.tipoPlaca) ?? 0) + item.quantidade
        )
      );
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

export function calcularMetricasAvancadas(
  dados: ProductionData[]
): AdvancedMetrics {
  const total = dados.reduce((sum, item) => sum + item.quantidade, 0);
  const clientes = agruparPorCliente(dados);
  const porMes = agruparPorMes(dados);
  const ordenados = Object.values(clientes)
    .map(items => items.reduce((sum, item) => sum + item.quantidade, 0))
    .sort((a, b) => b - a);
  const obrasTotal = dados
    .filter(item => item.cliente.toUpperCase().includes("OBRAS"))
    .reduce((sum, item) => sum + item.quantidade, 0);
  const lastTwo = porMes.slice(-2);
  const crescimentoUltimoMes =
    lastTwo.length === 2 && lastTwo[0].total > 0
      ? Math.round(
          ((lastTwo[1].total - lastTwo[0].total) / lastTwo[0].total) * 1000
        ) / 10
      : null;

  return {
    totalClientes: Object.keys(clientes).length,
    totalProdutos: new Set(dados.map(item => item.tipoPlaca)).size,
    quantidadeClientesObras: Object.keys(clientes).filter(nome =>
      nome.toUpperCase().includes("OBRAS")
    ).length,
    participacaoObras:
      total > 0 ? Math.round((obrasTotal / total) * 1000) / 10 : 0,
    participacaoTop5Clientes:
      total > 0
        ? Math.round(
            (ordenados.slice(0, 5).reduce((sum, item) => sum + item, 0) /
              total) *
              1000
          ) / 10
        : 0,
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
  return Array.from(new Set(meses)).sort(
    (a, b) => ordemDoMes(a) - ordemDoMes(b) || a.localeCompare(b)
  );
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

function quantidadePorModeloEMes(
  dados: ProductionData[]
): Map<string, Map<string, number>> {
  const resultado = new Map<string, Map<string, number>>();
  dados.forEach(item => {
    const porMes = resultado.get(item.tipoPlaca) ?? new Map<string, number>();
    porMes.set(item.mes, (porMes.get(item.mes) ?? 0) + item.quantidade);
    resultado.set(item.tipoPlaca, porMes);
  });
  return resultado;
}

/** Retorna cada modelo produzido em cada mês, com a participação no mês. */
export function obterModelosPorMes(dados: ProductionData[]): ModeloPorMes[] {
  const totaisPorMes = new Map<string, number>();
  dados.forEach(item =>
    totaisPorMes.set(
      item.mes,
      (totaisPorMes.get(item.mes) ?? 0) + item.quantidade
    )
  );

  const valores: ModeloPorMes[] = [];
  quantidadePorModeloEMes(dados).forEach((porMes, tipoPlaca) => {
    porMes.forEach((quantidade, mes) => {
      const totalMes = totaisPorMes.get(mes) ?? 0;
      valores.push({
        mes,
        tipoPlaca,
        quantidade,
        participacaoMes:
          totalMes > 0
            ? arredondarPercentual((quantidade / totalMes) * 100)
            : 0,
      });
    });
  });

  return valores.sort(
    (a, b) =>
      ordemDoMes(a.mes) - ordemDoMes(b.mes) ||
      a.mes.localeCompare(b.mes) ||
      b.quantidade - a.quantidade ||
      a.tipoPlaca.localeCompare(b.tipoPlaca)
  );
}

/** Cria a matriz completa de modelos (linhas) por mês (colunas). */
export function criarMatrizModeloMes(dados: ProductionData[]): MatrizModeloMes {
  const porModelo = quantidadePorModeloEMes(dados);
  const meses = ordenarMeses(dados.map(item => item.mes));
  const linhas = Array.from(porModelo.entries())
    .map(([tipoPlaca, porMes]) => ({
      tipoPlaca,
      valores: Object.fromEntries(
        meses.map(mes => [mes, porMes.get(mes) ?? 0])
      ),
      total: Array.from(porMes.values()).reduce(
        (sum, quantidade) => sum + quantidade,
        0
      ),
    }))
    .sort(
      (a, b) => b.total - a.total || a.tipoPlaca.localeCompare(b.tipoPlaca)
    );
  return { meses, linhas };
}

/** Resume volume, pedidos, modelos ativos e variação para cada mês. */
export function calcularResumoMensal(dados: ProductionData[]): ResumoMensal[] {
  const meses = ordenarMeses(dados.map(item => item.mes));
  const resumo: ResumoMensal[] = [];
  meses.forEach((mes, index) => {
    const itens = dados.filter(item => item.mes === mes);
    const total = itens.reduce((sum, item) => sum + item.quantidade, 0);
    const porModelo = new Map<string, number>();
    itens.forEach(item =>
      porModelo.set(
        item.tipoPlaca,
        (porModelo.get(item.tipoPlaca) ?? 0) + item.quantidade
      )
    );
    const modeloEstrela = Array.from(porModelo.entries()).sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
    )[0];
    const anterior = index > 0 ? (resumo[index - 1]?.total ?? 0) : 0;
    resumo.push({
      mes,
      total,
      numeroPedidos: new Set(itens.map(item => item.romaneio).filter(Boolean))
        .size,
      modelosAtivos: porModelo.size,
      modeloEstrela: modeloEstrela?.[0] ?? "N/A",
      participacaoModeloEstrela:
        total > 0 && modeloEstrela
          ? arredondarPercentual((modeloEstrela[1] / total) * 100)
          : 0,
      variacaoPercentual:
        index > 0 && anterior > 0
          ? arredondarPercentual(((total - anterior) / anterior) * 100)
          : null,
    });
  });
  return resumo;
}

/** Consolida o mix de modelos no período e evidencia concentração e recorrência mensal. */
export function analisarMixModelos(
  dados: ProductionData[]
): AnaliseMixModelo[] {
  const totalGeral = dados.reduce((sum, item) => sum + item.quantidade, 0);
  const matriz = criarMatrizModeloMes(dados);
  return matriz.linhas.map(linha => {
    const mesesComProducao = matriz.meses.filter(mes => linha.valores[mes] > 0);
    const pico = mesesComProducao
      .slice()
      .sort(
        (a, b) =>
          linha.valores[b] - linha.valores[a] || ordemDoMes(a) - ordemDoMes(b)
      )[0];
    return {
      tipoPlaca: linha.tipoPlaca,
      total: linha.total,
      participacao:
        totalGeral > 0
          ? arredondarPercentual((linha.total / totalGeral) * 100)
          : 0,
      mesesAtivos: mesesComProducao.length,
      mediaMensal:
        mesesComProducao.length > 0
          ? Math.round((linha.total / mesesComProducao.length) * 10) / 10
          : 0,
      mesPico: pico ?? "N/A",
      quantidadeMesPico: pico ? linha.valores[pico] : 0,
    };
  });
}

/** Compara dois ou mais meses usando a mesma matriz de modelos do dashboard. */
export function compararMeses(
  dados: ProductionData[],
  mesesSelecionados?: string[]
): ComparacaoMeses {
  const mesesDisponiveis = ordenarMeses(dados.map(item => item.mes));
  const meses = ordenarMeses(
    mesesSelecionados?.filter(mes => mesesDisponiveis.includes(mes)) ??
      mesesDisponiveis
  );
  const matriz = criarMatrizModeloMes(dados);
  const linhas = matriz.linhas.map(linha => {
    const valores = Object.fromEntries(
      meses.map(mes => [mes, linha.valores[mes] ?? 0])
    );
    const primeiro = valores[meses[0]] ?? 0;
    const ultimo = valores[meses[meses.length - 1]] ?? 0;
    return {
      tipoPlaca: linha.tipoPlaca,
      valores,
      total: Object.values(valores).reduce(
        (sum, quantidade) => sum + quantidade,
        0
      ),
      diferencaPrimeiroUltimo: ultimo - primeiro,
      variacaoPercentual:
        meses.length > 1 && primeiro > 0
          ? arredondarPercentual(((ultimo - primeiro) / primeiro) * 100)
          : null,
    };
  });
  const totaisPorMes = new Map(
    calcularResumoMensal(dados).map(item => [item.mes, item.total])
  );
  const totais = meses.map((mes, index) => {
    const anterior = index > 0 ? (totaisPorMes.get(meses[index - 1]) ?? 0) : 0;
    const total = totaisPorMes.get(mes) ?? 0;
    return {
      mes,
      total,
      variacaoPercentual:
        index > 0 && anterior > 0
          ? arredondarPercentual(((total - anterior) / anterior) * 100)
          : null,
    };
  });
  return { meses, linhas, totais };
}

function arredondar(valor: number, casas = 1): number {
  const fator = 10 ** casas;
  return Math.round(valor * fator) / fator;
}

function mediana(valores: number[]): number {
  if (valores.length === 0) return 0;
  const ordenados = [...valores].sort((a, b) => a - b);
  const meio = Math.floor(ordenados.length / 2);
  return ordenados.length % 2 === 0
    ? (ordenados[meio - 1] + ordenados[meio]) / 2
    : ordenados[meio];
}

function periodoOrdenavel(ano: number, mes: string): number {
  return ano * 12 + ordemDoMes(mes);
}

function periodoLabel(ano: number, mes: string): string {
  return `${mes}/${ano}`;
}

function periodoKey(ano: number, mes: string): string {
  return `${ano}-${String(ordemDoMes(mes) + 1).padStart(2, "0")}`;
}

function ordenarPontos(
  pontos: MonthlyProductionPoint[]
): MonthlyProductionPoint[] {
  return pontos.sort(
    (a, b) => periodoOrdenavel(a.ano, a.mes) - periodoOrdenavel(b.ano, b.mes)
  );
}

function dentroDoPeriodo(
  item: ProductionData,
  periodo: PeriodSelection
): boolean {
  const indice = ordemDoMes(item.mes);
  const inicio = ordemDoMes(periodo.mesInicio);
  const fim = ordemDoMes(periodo.mesFim);
  if (
    item.ano !== periodo.ano ||
    inicio === MESES.length ||
    fim === MESES.length
  )
    return false;
  return indice >= Math.min(inicio, fim) && indice <= Math.max(inicio, fim);
}

function volumePorCliente(dados: ProductionData[]): Map<string, number> {
  const volumes = new Map<string, number>();
  dados.forEach(item =>
    volumes.set(
      item.cliente,
      (volumes.get(item.cliente) ?? 0) + item.quantidade
    )
  );
  return volumes;
}

function volumePorTipo(dados: ProductionData[]): Map<string, number> {
  const volumes = new Map<string, number>();
  dados.forEach(item =>
    volumes.set(
      item.tipoPlaca,
      (volumes.get(item.tipoPlaca) ?? 0) + item.quantidade
    )
  );
  return volumes;
}

function maiorMenor(entries: Map<string, number>): {
  maior: VolumeEntity | null;
  menor: VolumeEntity | null;
} {
  const valores = Array.from(entries, ([nome, quantidade]) => ({
    nome,
    quantidade,
  }));
  if (valores.length === 0) return { maior: null, menor: null };
  valores.sort(
    (a, b) => b.quantidade - a.quantidade || a.nome.localeCompare(b.nome)
  );
  const maior = valores[0];
  const menor = [...valores].sort(
    (a, b) => a.quantidade - b.quantidade || a.nome.localeCompare(b.nome)
  )[0];
  return { maior, menor };
}

/** Métricas estatísticas calculadas exclusivamente sobre os dados filtrados. */
export function calcularMetricasExecutivas(
  dados: ProductionData[]
): ExecutiveMetrics {
  const totalProducao = dados.reduce((sum, item) => sum + item.quantidade, 0);
  const clientes = volumePorCliente(dados);
  const valoresClientes = Array.from(clientes.values());
  const periodos = new Set(dados.map(item => periodoKey(item.ano, item.mes)));
  const tipos = new Set(dados.map(item => item.tipoPlaca));
  const mediaPorCliente = valoresClientes.length
    ? totalProducao / valoresClientes.length
    : 0;
  const mediaMensal = periodos.size ? totalProducao / periodos.size : 0;
  const mediaPorTipo = tipos.size ? totalProducao / tipos.size : 0;
  const variancia = valoresClientes.length
    ? valoresClientes.reduce(
        (sum, valor) => sum + (valor - mediaPorCliente) ** 2,
        0
      ) / valoresClientes.length
    : 0;
  return {
    totalProducao,
    totalClientes: clientes.size,
    mediaPorCliente: arredondar(mediaPorCliente),
    medianaPorCliente: arredondar(mediana(valoresClientes)),
    minimoPorCliente: valoresClientes.length ? Math.min(...valoresClientes) : 0,
    maximoPorCliente: valoresClientes.length ? Math.max(...valoresClientes) : 0,
    desvioPadraoPorCliente: arredondar(Math.sqrt(variancia)),
    mediaMensal: arredondar(mediaMensal),
    mediaPorTipo: arredondar(mediaPorTipo),
    mesesComProducao: periodos.size,
    diasProducao: null,
    diasSemProducao: null,
    dadosDiariosDisponiveis: false,
  };
}

/** Detalha cada cliente, incluindo mix e evolução anual/mensal disponível no schema. */
export function analisarClientes(dados: ProductionData[]): ClientAnalysis[] {
  const totalGeral = dados.reduce((sum, item) => sum + item.quantidade, 0);
  const porCliente = new Map<string, ProductionData[]>();
  dados.forEach(item =>
    porCliente.set(item.cliente, [
      ...(porCliente.get(item.cliente) ?? []),
      item,
    ])
  );
  return Array.from(porCliente.entries())
    .map(([cliente, itens]) => {
      const total = itens.reduce((sum, item) => sum + item.quantidade, 0);
      const porTipo = volumePorTipo(itens);
      const porPeriodo = new Map<
        string,
        { ano: number; mes: string; quantidade: number }
      >();
      itens.forEach(item => {
        const key = periodoKey(item.ano, item.mes);
        const atual = porPeriodo.get(key);
        porPeriodo.set(key, {
          ano: item.ano,
          mes: item.mes,
          quantidade: (atual?.quantidade ?? 0) + item.quantidade,
        });
      });
      const evolucaoMensal = ordenarPontos(
        Array.from(porPeriodo.values()).map(item => ({
          periodo: periodoLabel(item.ano, item.mes),
          mes: item.mes,
          ano: item.ano,
          quantidade: item.quantidade,
        }))
      );
      const tiposOrdenados = Array.from(porTipo, ([nome, quantidade]) => ({
        nome,
        quantidade,
      })).sort(
        (a, b) => b.quantidade - a.quantidade || a.nome.localeCompare(b.nome)
      );
      const mesesAtivos = evolucaoMensal.length;
      const meses = evolucaoMensal.map(item => ({
        nome: item.periodo,
        quantidade: item.quantidade,
      }));
      const maiorMes = meses.length
        ? [...meses].sort(
            (a, b) =>
              b.quantidade - a.quantidade || a.nome.localeCompare(b.nome)
          )[0]
        : null;
      const menorMes = meses.length
        ? [...meses].sort(
            (a, b) =>
              a.quantidade - b.quantidade || a.nome.localeCompare(b.nome)
          )[0]
        : null;
      return {
        cliente,
        total,
        tipos: porTipo.size,
        tipoMaisProduzido: tiposOrdenados[0]?.nome ?? "N/A",
        tipoMenosProduzido: tiposOrdenados.at(-1)?.nome ?? "N/A",
        mediaPorTipo: arredondar(porTipo.size ? total / porTipo.size : 0),
        participacao: totalGeral ? arredondar((total / totalGeral) * 100) : 0,
        mediaMensal: arredondar(mesesAtivos ? total / mesesAtivos : 0),
        maiorMes,
        menorMes,
        evolucaoMensal,
      };
    })
    .sort((a, b) => b.total - a.total || a.cliente.localeCompare(b.cliente));
}

/** Analisa cada tipo de placa de modo independente da análise de clientes. */
export function analisarTipos(dados: ProductionData[]): TypeAnalysis[] {
  const totalGeral = dados.reduce((sum, item) => sum + item.quantidade, 0);
  const porTipo = new Map<string, ProductionData[]>();
  dados.forEach(item =>
    porTipo.set(item.tipoPlaca, [...(porTipo.get(item.tipoPlaca) ?? []), item])
  );
  return Array.from(porTipo.entries())
    .map(([tipoPlaca, itens]) => {
      const total = itens.reduce((sum, item) => sum + item.quantidade, 0);
      const porCliente = volumePorCliente(itens);
      const porPeriodo = new Map<
        string,
        { ano: number; mes: string; quantidade: number }
      >();
      itens.forEach(item => {
        const key = periodoKey(item.ano, item.mes);
        const atual = porPeriodo.get(key);
        porPeriodo.set(key, {
          ano: item.ano,
          mes: item.mes,
          quantidade: (atual?.quantidade ?? 0) + item.quantidade,
        });
      });
      const evolucaoMensal = ordenarPontos(
        Array.from(porPeriodo.values()).map(item => ({
          periodo: periodoLabel(item.ano, item.mes),
          mes: item.mes,
          ano: item.ano,
          quantidade: item.quantidade,
        }))
      );
      const extremos = maiorMenor(porCliente);
      return {
        tipoPlaca,
        total,
        clientes: porCliente.size,
        mediaPorCliente: arredondar(
          porCliente.size ? total / porCliente.size : 0
        ),
        maiorCliente: extremos.maior,
        menorCliente: extremos.menor,
        participacao: totalGeral ? arredondar((total / totalGeral) * 100) : 0,
        evolucaoMensal,
      };
    })
    .sort(
      (a, b) => b.total - a.total || a.tipoPlaca.localeCompare(b.tipoPlaca)
    );
}

function resumoDoPeriodo(
  dados: ProductionData[],
  periodo: PeriodSelection,
  label: string
): PeriodSummary {
  const itens = dados.filter(item => dentroDoPeriodo(item, periodo));
  const clientes = volumePorCliente(itens);
  const tipos = volumePorTipo(itens);
  const total = itens.reduce((sum, item) => sum + item.quantidade, 0);
  const mesesIncluidos = Array.from(
    new Set(itens.map(item => periodoLabel(item.ano, item.mes)))
  ).sort((a, b) => a.localeCompare(b));
  const maiorCliente = maiorMenor(clientes).maior;
  const tipoMaisProduzido =
    Array.from(tipos.entries()).sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
    )[0]?.[0] ?? "N/A";
  return {
    label,
    total,
    mediaMensal: arredondar(
      mesesIncluidos.length ? total / mesesIncluidos.length : 0
    ),
    mediaPorCliente: arredondar(clientes.size ? total / clientes.size : 0),
    clientes: clientes.size,
    tipos: tipos.size,
    maiorCliente,
    tipoMaisProduzido,
    mesesIncluidos,
  };
}

function alteracoesPorEntidade<T extends ClientPeriodChange | TypePeriodChange>(
  a: Map<string, number>,
  b: Map<string, number>,
  kind: "cliente" | "tipo"
): {
  novos: string[];
  perdidos: string[];
  aumentaram: T[];
  diminuiram: T[];
  estaveis: T[];
} {
  const nomes = new Set<string>(
    Array.from(a.keys()).concat(Array.from(b.keys()))
  );
  const novos: string[] = [];
  const perdidos: string[] = [];
  const aumentaram: T[] = [];
  const diminuiram: T[] = [];
  const estaveis: T[] = [];
  nomes.forEach(nome => {
    const periodoA = a.get(nome) ?? 0;
    const periodoB = b.get(nome) ?? 0;
    const diferencaAbsoluta = periodoB - periodoA;
    const diferencaPercentual =
      periodoA > 0 ? arredondar((diferencaAbsoluta / periodoA) * 100) : null;
    const mudanca = {
      ...(kind === "tipo" ? { tipoPlaca: nome } : { cliente: nome }),
      periodoA,
      periodoB,
      diferencaAbsoluta,
      diferencaPercentual,
    } as unknown as T;
    if (periodoA === 0 && periodoB > 0) novos.push(nome);
    else if (periodoA > 0 && periodoB === 0) perdidos.push(nome);
    else if (diferencaAbsoluta > 0) aumentaram.push(mudanca);
    else if (diferencaAbsoluta < 0) diminuiram.push(mudanca);
    else if (periodoA > 0) estaveis.push(mudanca);
  });
  const order = (left: T, right: T) =>
    Math.abs(right.diferencaAbsoluta) - Math.abs(left.diferencaAbsoluta);
  aumentaram.sort(order);
  diminuiram.sort(order);
  estaveis.sort(order);
  novos.sort();
  perdidos.sort();
  return { novos, perdidos, aumentaram, diminuiram, estaveis };
}

function periodoPadrao(dados: ProductionData[]): {
  a?: PeriodSelection;
  b?: PeriodSelection;
} {
  const disponiveis = obterPeriodosDisponiveis(dados);
  if (disponiveis.length < 2) return {};
  const anos = Array.from(new Set(disponiveis.map(item => item.ano))).sort(
    (a, b) => a - b
  );
  if (anos.length >= 2) {
    return {
      a: { ano: anos[0], mesInicio: "JANEIRO", mesFim: "DEZEMBRO" },
      b: { ano: anos.at(-1)!, mesInicio: "JANEIRO", mesFim: "DEZEMBRO" },
    };
  }
  const primeiro = disponiveis[0];
  const ultimo = disponiveis.at(-1)!;
  return {
    a: { ano: primeiro.ano, mesInicio: primeiro.mes, mesFim: primeiro.mes },
    b: { ano: ultimo.ano, mesInicio: ultimo.mes, mesFim: ultimo.mes },
  };
}

export function obterPeriodosDisponiveis(
  dados: ProductionData[]
): AvailablePeriod[] {
  const vistos = new Set<string>();
  return dados
    .map(item => ({ ano: item.ano, mes: item.mes }))
    .filter(item => {
      const key = `${item.ano}-${item.mes}`;
      if (vistos.has(key)) return false;
      vistos.add(key);
      return true;
    })
    .sort((a, b) => a.ano - b.ano || ordemDoMes(a.mes) - ordemDoMes(b.mes));
}

/** Compara intervalos de meses/anos; os dados sem data diária não inventam dias. */
export function compararPeriodos(
  dados: ProductionData[],
  periodoA?: PeriodSelection,
  periodoB?: PeriodSelection
): PeriodComparison {
  const padrao = periodoPadrao(dados);
  const a = periodoA ?? padrao.a;
  const b = periodoB ?? padrao.b;
  const vazio: PeriodSummary = {
    label: "Não disponível",
    total: 0,
    mediaMensal: 0,
    mediaPorCliente: 0,
    clientes: 0,
    tipos: 0,
    maiorCliente: null,
    tipoMaisProduzido: "N/A",
    mesesIncluidos: [],
  };
  if (
    !a ||
    !b ||
    (a.ano === b.ano && a.mesInicio === b.mesInicio && a.mesFim === b.mesFim)
  )
    return {
      disponivel: false,
      motivo:
        "São necessários pelo menos dois períodos distintos com ano e mês disponíveis.",
      periodoA: a ? resumoDoPeriodo(dados, a, "Período A") : vazio,
      periodoB: b ? resumoDoPeriodo(dados, b, "Período B") : vazio,
      diferencaAbsoluta: 0,
      diferencaPercentual: null,
      clientesNovos: [],
      clientesPerdidos: [],
      clientesAumentaram: [],
      clientesDiminuiram: [],
      clientesEstaveis: [],
      tiposAumentaram: [],
      tiposDiminuiram: [],
    };
  const resumoA = resumoDoPeriodo(dados, a, "Período A");
  const resumoB = resumoDoPeriodo(dados, b, "Período B");
  const clientes = alteracoesPorEntidade<ClientPeriodChange>(
    volumePorCliente(dados.filter(item => dentroDoPeriodo(item, a))),
    volumePorCliente(dados.filter(item => dentroDoPeriodo(item, b))),
    "cliente"
  );
  const tipos = alteracoesPorEntidade<TypePeriodChange>(
    volumePorTipo(dados.filter(item => dentroDoPeriodo(item, a))),
    volumePorTipo(dados.filter(item => dentroDoPeriodo(item, b))),
    "tipo"
  );
  const diferencaAbsoluta = resumoB.total - resumoA.total;
  return {
    disponivel: true,
    motivo: null,
    periodoA: resumoA,
    periodoB: resumoB,
    diferencaAbsoluta,
    diferencaPercentual:
      resumoA.total > 0
        ? arredondar((diferencaAbsoluta / resumoA.total) * 100)
        : null,
    clientesNovos: clientes.novos,
    clientesPerdidos: clientes.perdidos,
    clientesAumentaram: clientes.aumentaram,
    clientesDiminuiram: clientes.diminuiram,
    clientesEstaveis: clientes.estaveis,
    tiposAumentaram: tipos.aumentaram,
    tiposDiminuiram: tipos.diminuiram,
  };
}

/** Texto determinístico, sem LLM: todas as frases derivam dos agregados acima. */
export function gerarRelatorioDeterministico(
  comparacao: PeriodComparison,
  dados: ProductionData[]
): string {
  const metrics = calcularMetricasExecutivas(dados);
  if (!comparacao.disponivel)
    return `Relatório de produção: ${comparacao.motivo ?? "comparação indisponível"} No recorte atual existem ${metrics.totalProducao.toLocaleString("pt-BR")} placas e ${metrics.totalClientes.toLocaleString("pt-BR")} clientes.`;
  const sinal = comparacao.diferencaAbsoluta >= 0 ? "aumento" : "redução";
  const variacao =
    comparacao.diferencaPercentual === null
      ? "percentual não calculável (período A sem produção)"
      : `${Math.abs(comparacao.diferencaPercentual).toLocaleString("pt-BR")} %`;
  const maiorA = comparacao.periodoA.maiorCliente
    ? `${comparacao.periodoA.maiorCliente.nome} (${comparacao.periodoA.maiorCliente.quantidade.toLocaleString("pt-BR")})`
    : "sem cliente";
  const maiorB = comparacao.periodoB.maiorCliente
    ? `${comparacao.periodoB.maiorCliente.nome} (${comparacao.periodoB.maiorCliente.quantidade.toLocaleString("pt-BR")})`
    : "sem cliente";
  return `Resumo da produção — ${comparacao.periodoA.label} x ${comparacao.periodoB.label}. No período A foram produzidas ${comparacao.periodoA.total.toLocaleString("pt-BR")} placas, contra ${comparacao.periodoB.total.toLocaleString("pt-BR")} no período B, uma ${sinal} de ${Math.abs(comparacao.diferencaAbsoluta).toLocaleString("pt-BR")} placas (${variacao}). A média mensal foi de ${comparacao.periodoA.mediaMensal.toLocaleString("pt-BR")} no período A e ${comparacao.periodoB.mediaMensal.toLocaleString("pt-BR")} no período B. O maior cliente passou de ${maiorA} para ${maiorB}. Foram identificados ${comparacao.clientesNovos.length} clientes novos, ${comparacao.clientesPerdidos.length} clientes perdidos, ${comparacao.clientesAumentaram.length} clientes que aumentaram e ${comparacao.clientesDiminuiram.length} que diminuíram a produção. No recorte analisado, a média por cliente foi de ${metrics.mediaPorCliente.toLocaleString("pt-BR")} placas, a mediana foi de ${metrics.medianaPorCliente.toLocaleString("pt-BR")} e o desvio padrão foi de ${metrics.desvioPadraoPorCliente.toLocaleString("pt-BR")} .`;
}
