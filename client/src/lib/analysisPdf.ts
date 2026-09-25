import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type {
  ClientAnalysis,
  ExecutiveMetrics,
  PeriodComparison,
  TypeAnalysis,
} from "@shared/analytics";

export interface PdfSection {
  title: string;
  columns: string[];
  rows: Array<Array<string | number>>;
}

export interface ProductionAnalysisReportData {
  kpis: {
    totalProducao: number;
    numeroPedidos: number;
    ticketMedio: number;
    produtoEstrela: string;
  };
  metricasAvancadas: {
    totalClientes: number;
    totalProdutos: number;
    quantidadeClientesObras: number;
    participacaoObras: number;
    participacaoTop5Clientes: number;
    mesPico: string;
    crescimentoUltimoMes: number | null;
    mediaPorPedido: number;
    qualidadeImportacao: {
      validas: number;
      rejeitadas: number;
      duplicados: number;
    };
  };
  metricasExecutivas: ExecutiveMetrics;
  analiseClientes: ClientAnalysis[];
  analiseTipos: TypeAnalysis[];
  comparacaoPeriodos: PeriodComparison;
  relatorioDeterministico: string;
  tabelaProducao: Array<{
    cliente: string;
    itens: Array<{ tipoPlaca: string; quantidade: number }>;
    total: number;
  }>;
  rankingComuns: Array<{ posicao: number; nome: string; quantidade: number }>;
  rankingObras: Array<{ posicao: number; nome: string; quantidade: number }>;
  topProdutos: Array<{ nome: string; quantidade: number }>;
  resumoMensal: Array<{
    mes: string;
    total: number;
    numeroPedidos: number;
    modelosAtivos: number;
    modeloEstrela: string;
    participacaoModeloEstrela: number;
    variacaoPercentual: number | null;
  }>;
  modelosPorMes: Array<{
    mes: string;
    tipoPlaca: string;
    quantidade: number;
    participacaoMes: number;
  }>;
  matrizModeloMes: {
    meses: string[];
    linhas: Array<{
      tipoPlaca: string;
      valores: Record<string, number>;
      total: number;
    }>;
  };
  analiseMixModelos: Array<{
    tipoPlaca: string;
    total: number;
    participacao: number;
    mesesAtivos: number;
    mediaMensal: number;
    mesPico: string;
    quantidadeMesPico: number;
  }>;
  comparacaoMeses: {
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
  };
}

function safeFileName(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
}

export function downloadAnalysisPdf({
  title,
  subtitle,
  filterDescription,
  fileName,
  sections,
}: {
  title: string;
  subtitle?: string;
  filterDescription?: string;
  fileName: string;
  sections: PdfSection[];
}) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  let y = 36;

  const header = () => {
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageWidth, 27, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.text(title, 14, 12);
    doc.setFontSize(9);
    doc.text(
      subtitle || `Gerado em ${new Date().toLocaleString("pt-BR")}`,
      14,
      19
    );
    if (filterDescription) {
      doc.setFontSize(8);
      doc.text(`Filtro: ${filterDescription}`, 14, 24);
    }
    doc.setTextColor(30, 41, 59);
  };

  header();
  sections.forEach(section => {
    if (y > pageHeight - 45) {
      doc.addPage();
      header();
      y = 36;
    }
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text(section.title, 14, y);
    doc.setFont("helvetica", "normal");
    autoTable(doc, {
      startY: y + 4,
      head: [section.columns],
      body: section.rows,
      theme: "grid",
      headStyles: { fillColor: [37, 99, 235], textColor: 255 },
      alternateRowStyles: { fillColor: [241, 245, 249] },
      styles: { fontSize: 8, cellPadding: 2.5, textColor: [30, 41, 59] },
      margin: { left: 14, right: 14 },
    });
    y =
      ((doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable
        ?.finalY ?? y + 25) + 13;
  });

  doc.save(
    `${safeFileName(fileName)}-${new Date().toISOString().slice(0, 10)}.pdf`
  );
}

const formatNumber = (value: number) => value.toLocaleString("pt-BR");
const formatPercent = (value: number | null) =>
  value === null ? "—" : `${value.toLocaleString("pt-BR")}%`;

/** Exporta o relatório completo com a mesma ordem de leitura das abas do dashboard. */
export function downloadProductionAnalysisPdf({
  title = "BI Produção · Relatório completo",
  subtitle,
  filterDescription,
  fileName = "relatorio-producao-completo",
  data,
}: {
  title?: string;
  subtitle?: string;
  filterDescription?: string;
  fileName?: string;
  data: ProductionAnalysisReportData;
}) {
  const sections: PdfSection[] = [
    {
      title: "Visão geral e KPIs",
      columns: ["Indicador", "Resultado"],
      rows: [
        ["Produção total", formatNumber(data.kpis.totalProducao)],
        ["Pedidos", formatNumber(data.kpis.numeroPedidos)],
        ["Ticket médio", formatNumber(data.kpis.ticketMedio)],
        ["Produto estrela", data.kpis.produtoEstrela],
        ["Clientes ativos", formatNumber(data.metricasAvancadas.totalClientes)],
        ["Mix de produtos", formatNumber(data.metricasAvancadas.totalProdutos)],
        [
          "Participação de obras",
          `${data.metricasAvancadas.participacaoObras.toLocaleString("pt-BR")}%`,
        ],
        [
          "Participação Top 5 clientes",
          `${data.metricasAvancadas.participacaoTop5Clientes.toLocaleString("pt-BR")}%`,
        ],
        ["Mês de pico", data.metricasAvancadas.mesPico],
        [
          "Crescimento do último mês",
          formatPercent(data.metricasAvancadas.crescimentoUltimoMes),
        ],
        [
          "Qualidade da importação",
          `${data.metricasAvancadas.qualidadeImportacao.validas} válidas · ${data.metricasAvancadas.qualidadeImportacao.rejeitadas} rejeitadas · ${data.metricasAvancadas.qualidadeImportacao.duplicados} duplicados`,
        ],
      ],
    },
    {
      title: "Métricas executivas",
      columns: ["Indicador", "Resultado", "Observação"],
      rows: [
        [
          "Produção total",
          formatNumber(data.metricasExecutivas.totalProducao),
          "Dados filtrados",
        ],
        [
          "Clientes",
          formatNumber(data.metricasExecutivas.totalClientes),
          "Clientes com produção",
        ],
        [
          "Média por cliente",
          formatNumber(data.metricasExecutivas.mediaPorCliente),
          "Placas por cliente",
        ],
        [
          "Mediana por cliente",
          formatNumber(data.metricasExecutivas.medianaPorCliente),
          "Mediana dos totais",
        ],
        [
          "Mínimo / máximo",
          `${formatNumber(data.metricasExecutivas.minimoPorCliente)} / ${formatNumber(data.metricasExecutivas.maximoPorCliente)}`,
          "Por cliente",
        ],
        [
          "Desvio padrão",
          formatNumber(data.metricasExecutivas.desvioPadraoPorCliente),
          "Populacional",
        ],
        [
          "Média mensal",
          formatNumber(data.metricasExecutivas.mediaMensal),
          `${data.metricasExecutivas.mesesComProducao} mês(es) com produção`,
        ],
        [
          "Média por tipo",
          formatNumber(data.metricasExecutivas.mediaPorTipo),
          "Por tipo de placa",
        ],
        [
          "Dias de produção",
          data.metricasExecutivas.diasProducao === null
            ? "Não disponível"
            : formatNumber(data.metricasExecutivas.diasProducao),
          "O schema atual não possui data diária",
        ],
      ],
    },
    {
      title: "Análise independente por cliente",
      columns: [
        "Cliente",
        "Total",
        "Tipos",
        "Tipo mais produzido",
        "Média/tipo",
        "Participação",
        "Média/mês",
      ],
      rows: data.analiseClientes.map(item => [
        item.cliente,
        formatNumber(item.total),
        formatNumber(item.tipos),
        item.tipoMaisProduzido,
        formatNumber(item.mediaPorTipo),
        `${item.participacao.toLocaleString("pt-BR")}%`,
        formatNumber(item.mediaMensal),
      ]),
    },
    {
      title: "Análise independente por tipo de placa",
      columns: [
        "Tipo",
        "Total",
        "Clientes",
        "Média/cliente",
        "Maior cliente",
        "Menor cliente",
        "Participação",
      ],
      rows: data.analiseTipos.map(item => [
        item.tipoPlaca,
        formatNumber(item.total),
        formatNumber(item.clientes),
        formatNumber(item.mediaPorCliente),
        item.maiorCliente
          ? `${item.maiorCliente.nome} (${formatNumber(item.maiorCliente.quantidade)})`
          : "—",
        item.menorCliente
          ? `${item.menorCliente.nome} (${formatNumber(item.menorCliente.quantidade)})`
          : "—",
        `${item.participacao.toLocaleString("pt-BR")}%`,
      ]),
    },
    {
      title: "Comparação de períodos A × B",
      columns: ["Indicador", "Período A", "Período B", "Diferença"],
      rows: [
        [
          "Produção total",
          formatNumber(data.comparacaoPeriodos.periodoA.total),
          formatNumber(data.comparacaoPeriodos.periodoB.total),
          formatNumber(data.comparacaoPeriodos.diferencaAbsoluta),
        ],
        [
          "Média mensal",
          formatNumber(data.comparacaoPeriodos.periodoA.mediaMensal),
          formatNumber(data.comparacaoPeriodos.periodoB.mediaMensal),
          formatNumber(
            data.comparacaoPeriodos.periodoB.mediaMensal -
              data.comparacaoPeriodos.periodoA.mediaMensal
          ),
        ],
        [
          "Média por cliente",
          formatNumber(data.comparacaoPeriodos.periodoA.mediaPorCliente),
          formatNumber(data.comparacaoPeriodos.periodoB.mediaPorCliente),
          formatNumber(
            data.comparacaoPeriodos.periodoB.mediaPorCliente -
              data.comparacaoPeriodos.periodoA.mediaPorCliente
          ),
        ],
        [
          "Clientes",
          formatNumber(data.comparacaoPeriodos.periodoA.clientes),
          formatNumber(data.comparacaoPeriodos.periodoB.clientes),
          `${data.comparacaoPeriodos.clientesNovos.length} novos · ${data.comparacaoPeriodos.clientesPerdidos.length} perdidos`,
        ],
        [
          "Tipos",
          formatNumber(data.comparacaoPeriodos.periodoA.tipos),
          formatNumber(data.comparacaoPeriodos.periodoB.tipos),
          `${data.comparacaoPeriodos.tiposAumentaram.length} aumentaram · ${data.comparacaoPeriodos.tiposDiminuiram.length} diminuíram`,
        ],
        [
          "Variação percentual",
          "—",
          "—",
          formatPercent(data.comparacaoPeriodos.diferencaPercentual),
        ],
      ],
    },
    {
      title: "Relatório textual determinístico",
      columns: ["Relatório"],
      rows: [[data.relatorioDeterministico]],
    },
    {
      title: "Produção por cliente e modelo",
      columns: ["Cliente", "Modelo", "Quantidade"],
      rows: data.tabelaProducao
        .flatMap(row => [
          ...row.itens.map(item => [
            row.cliente,
            item.tipoPlaca,
            formatNumber(item.quantidade),
          ]),
          [`Subtotal · ${row.cliente}`, "", formatNumber(row.total)],
        ])
        .concat([["TOTAL GERAL", "", formatNumber(data.kpis.totalProducao)]]),
    },
    {
      title: "Rankings e produtos",
      columns: ["Grupo", "Posição", "Cliente/produto", "Quantidade"],
      rows: [
        ...data.rankingComuns.map(item => [
          "Clientes comuns",
          item.posicao,
          item.nome,
          formatNumber(item.quantidade),
        ]),
        ...data.rankingObras.map(item => [
          "Clientes de obras",
          item.posicao,
          item.nome,
          formatNumber(item.quantidade),
        ]),
        ...data.topProdutos.map((item, index) => [
          "Top produtos",
          index + 1,
          item.nome,
          formatNumber(item.quantidade),
        ]),
      ],
    },
    {
      title: "Aba mensal · resumo",
      columns: [
        "Mês",
        "Total",
        "Pedidos",
        "Modelos ativos",
        "Modelo estrela",
        "% do modelo estrela",
        "Variação",
      ],
      rows: data.resumoMensal.map(item => [
        item.mes,
        formatNumber(item.total),
        formatNumber(item.numeroPedidos),
        formatNumber(item.modelosAtivos),
        item.modeloEstrela,
        `${item.participacaoModeloEstrela.toLocaleString("pt-BR")}%`,
        formatPercent(item.variacaoPercentual),
      ]),
    },
    {
      title: "Aba mensal · modelos produzidos por mês",
      columns: ["Mês", "Modelo", "Quantidade", "Participação no mês"],
      rows: data.modelosPorMes.map(item => [
        item.mes,
        item.tipoPlaca,
        formatNumber(item.quantidade),
        `${item.participacaoMes.toLocaleString("pt-BR")}%`,
      ]),
    },
    {
      title: "Aba mix · matriz modelo × mês",
      columns: ["Modelo", ...data.matrizModeloMes.meses, "Total"],
      rows: data.matrizModeloMes.linhas.map(linha => [
        linha.tipoPlaca,
        ...data.matrizModeloMes.meses.map(mes =>
          formatNumber(linha.valores[mes] ?? 0)
        ),
        formatNumber(linha.total),
      ]),
    },
    {
      title: "Aba mix · análise completa de modelos",
      columns: [
        "Modelo",
        "Total",
        "Participação",
        "Meses ativos",
        "Média mensal ativa",
        "Mês de pico",
        "Quantidade no pico",
      ],
      rows: data.analiseMixModelos.map(item => [
        item.tipoPlaca,
        formatNumber(item.total),
        `${item.participacao.toLocaleString("pt-BR")}%`,
        formatNumber(item.mesesAtivos),
        item.mediaMensal.toLocaleString("pt-BR"),
        item.mesPico,
        formatNumber(item.quantidadeMesPico),
      ]),
    },
    {
      title: "Aba comparação · dois ou mais meses",
      columns: [
        "Modelo",
        ...data.comparacaoMeses.meses,
        "Diferença inicial/final",
        "Variação",
      ],
      rows: [
        ...data.comparacaoMeses.linhas.map(linha => [
          linha.tipoPlaca,
          ...data.comparacaoMeses.meses.map(mes =>
            formatNumber(linha.valores[mes] ?? 0)
          ),
          formatNumber(linha.diferencaPrimeiroUltimo),
          formatPercent(linha.variacaoPercentual),
        ]),
        [
          "TOTAL",
          ...data.comparacaoMeses.totais.map(item => formatNumber(item.total)),
          "",
          "",
        ],
      ],
    },
  ];

  downloadAnalysisPdf({
    title,
    subtitle,
    filterDescription,
    fileName,
    sections,
  });
}
