export interface PeriodSelection {
  ano: number;
  mesInicio: string;
  mesFim: string;
}

export interface VolumeEntity {
  nome: string;
  quantidade: number;
}

export interface MonthlyProductionPoint {
  periodo: string;
  mes: string;
  ano: number;
  quantidade: number;
}

export interface ExecutiveMetrics {
  totalProducao: number;
  totalClientes: number;
  mediaPorCliente: number;
  medianaPorCliente: number;
  minimoPorCliente: number;
  maximoPorCliente: number;
  desvioPadraoPorCliente: number;
  mediaMensal: number;
  mediaPorTipo: number;
  mesesComProducao: number;
  diasProducao: number | null;
  diasSemProducao: number | null;
  dadosDiariosDisponiveis: boolean;
}

export interface ClientAnalysis {
  cliente: string;
  total: number;
  tipos: number;
  tipoMaisProduzido: string;
  tipoMenosProduzido: string;
  mediaPorTipo: number;
  participacao: number;
  mediaMensal: number;
  maiorMes: VolumeEntity | null;
  menorMes: VolumeEntity | null;
  evolucaoMensal: MonthlyProductionPoint[];
}

export interface TypeAnalysis {
  tipoPlaca: string;
  total: number;
  clientes: number;
  mediaPorCliente: number;
  maiorCliente: VolumeEntity | null;
  menorCliente: VolumeEntity | null;
  participacao: number;
  evolucaoMensal: MonthlyProductionPoint[];
}

export interface PeriodSummary {
  label: string;
  total: number;
  mediaMensal: number;
  mediaPorCliente: number;
  clientes: number;
  tipos: number;
  maiorCliente: VolumeEntity | null;
  tipoMaisProduzido: string;
  mesesIncluidos: string[];
}

export interface ClientPeriodChange {
  cliente: string;
  periodoA: number;
  periodoB: number;
  diferencaAbsoluta: number;
  diferencaPercentual: number | null;
}

export interface TypePeriodChange {
  tipoPlaca: string;
  periodoA: number;
  periodoB: number;
  diferencaAbsoluta: number;
  diferencaPercentual: number | null;
}

export interface PeriodComparison {
  disponivel: boolean;
  motivo: string | null;
  periodoA: PeriodSummary;
  periodoB: PeriodSummary;
  diferencaAbsoluta: number;
  diferencaPercentual: number | null;
  clientesNovos: string[];
  clientesPerdidos: string[];
  clientesAumentaram: ClientPeriodChange[];
  clientesDiminuiram: ClientPeriodChange[];
  clientesEstaveis: ClientPeriodChange[];
  tiposAumentaram: TypePeriodChange[];
  tiposDiminuiram: TypePeriodChange[];
}

export interface AvailablePeriod {
  ano: number;
  mes: string;
}
