import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";

const number = (value: number | null | undefined) => value === null || value === undefined ? "—" : value.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const date = (value: string | null | undefined) => value ? new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(new Date(value)) : "—";
const period = (month: string | null | undefined, year: number | null | undefined) => month && year ? `${month}/${year}` : "—";
const statusLabels: Record<string, string> = {
  ENVIADO: "Enviado",
  ATRASADO: "Atrasado",
  PROXIMO_VENCIMENTO: "Próximo do vencimento",
  AGUARDANDO_ENVIO: "Aguardando envio",
  SEM_DATA_CADASTRO: "Sem data de cadastro",
};

function StatusBadge({ status }: { status: string }) {
  const color = status === "ENVIADO"
    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
    : status === "ATRASADO"
      ? "bg-destructive/15 text-destructive"
      : status === "PROXIMO_VENCIMENTO"
        ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
        : "bg-muted text-muted-foreground";
  return <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${color}`}>{statusLabels[status] ?? status}</span>;
}

function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return <Card><CardContent className="p-4"><p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-semibold text-foreground">{value}</p>{hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}</CardContent></Card>;
}

export default function ClientProductionAnalysis({ clientes }: { clientes: string[] }) {
  const [view, setView] = useState<"CLIENTE" | "PRAZOS">("CLIENTE");
  const [cliente, setCliente] = useState(clientes[0] ?? "");
  const [mes, setMes] = useState("");
  const [ano, setAno] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");
  const [busca, setBusca] = useState("");
  const [situacao, setSituacao] = useState("TODOS");

  useEffect(() => {
    if (!cliente && clientes[0]) setCliente(clientes[0]);
    if (cliente && !clientes.includes(cliente)) setCliente(clientes[0] ?? "");
  }, [clientes, cliente]);

  const clientInput = useMemo(() => ({
    cliente,
    mes: mes || undefined,
    ano: ano ? Number(ano) : undefined,
    dataInicio: dataInicio || undefined,
    dataFim: dataFim || undefined,
  }), [cliente, mes, ano, dataInicio, dataFim]);
  const deadlineInput = useMemo(() => ({
    busca: busca || undefined,
    situacao: situacao as "TODOS" | "ENVIADO" | "ATRASADO" | "PROXIMO_VENCIMENTO" | "AGUARDANDO_ENVIO" | "SEM_DATA_CADASTRO",
    mes: mes || undefined,
    ano: ano ? Number(ano) : undefined,
    dataInicio: dataInicio || undefined,
    dataFim: dataFim || undefined,
  }), [busca, situacao, mes, ano, dataInicio, dataFim]);
  const clientQuery = trpc.production.getClientProductionAnalysis.useQuery(clientInput, { enabled: view === "CLIENTE" && Boolean(cliente) });
  const deadlineQuery = trpc.production.getIndividualDeadlineAnalysis.useQuery(deadlineInput, { enabled: view === "PRAZOS" });
  const clientData = clientQuery.data;
  const deadlineData = deadlineQuery.data;
  const years = clientData?.anosDisponiveis ?? [];
  const months = clientData?.mesesDisponiveis ?? [];

  const clearFilters = () => {
    setMes("");
    setAno("");
    setDataInicio("");
    setDataFim("");
  };

  return (
    <section data-print-block className="space-y-5" aria-label="Análise por cliente e acompanhamento individual">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Romaneios e prazos</p>
        <h2 className="mt-1 text-2xl font-semibold">Desempenho por cliente e acompanhamento individual</h2>
        <p className="mt-1 max-w-4xl text-sm text-muted-foreground">As visões são relacionadas, mas não misturam indicadores: o desempenho por cliente usa o histórico de expedições; o prazo é calculado individualmente desde a data de cadastro de cada falecido.</p>
      </div>

      <div data-print-ui className="flex flex-wrap gap-2 rounded-xl border border-border/70 bg-card p-2 shadow-sm">
        <Button variant={view === "CLIENTE" ? "default" : "ghost"} onClick={() => setView("CLIENTE")}>Desempenho por cliente</Button>
        <Button variant={view === "PRAZOS" ? "default" : "ghost"} onClick={() => setView("PRAZOS")}>Acompanhamento individual</Button>
      </div>

      <Card data-print-ui>
        <CardHeader><CardTitle>{view === "CLIENTE" ? "Filtros do histórico de expedição" : "Filtros dos prazos individuais"}</CardTitle></CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2 lg:grid-cols-6">
          {view === "CLIENTE" ? <label className="text-xs font-medium text-muted-foreground lg:col-span-2">Cliente<select value={cliente} onChange={event => setCliente(event.target.value)} className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="">Selecione um cliente</option>{clientes.map(item => <option key={item}>{item}</option>)}</select></label> : <label className="text-xs font-medium text-muted-foreground lg:col-span-2">Pesquisar falecido ou cliente<input value={busca} onChange={event => setBusca(event.target.value)} placeholder="Digite um nome" className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm" /></label>}
          <label className="text-xs font-medium text-muted-foreground">Mês<select value={mes} onChange={event => setMes(event.target.value)} className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="">Todos</option>{months.map(item => <option key={item}>{item}</option>)}</select></label>
          <label className="text-xs font-medium text-muted-foreground">Ano<select value={ano} onChange={event => setAno(event.target.value)} className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="">Todos</option>{years.map(item => <option key={item}>{item}</option>)}</select></label>
          {view === "PRAZOS" && <label className="text-xs font-medium text-muted-foreground">Situação<select value={situacao} onChange={event => setSituacao(event.target.value)} className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm"><option value="TODOS">Todas</option><option value="ATRASADO">Atrasados</option><option value="PROXIMO_VENCIMENTO">Próximos do vencimento</option><option value="AGUARDANDO_ENVIO">Aguardando envio</option><option value="ENVIADO">Já enviados</option><option value="SEM_DATA_CADASTRO">Sem data de cadastro</option></select></label>}
          <label className="text-xs font-medium text-muted-foreground">Data inicial<input type="date" value={dataInicio} onChange={event => setDataInicio(event.target.value)} className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm" /></label>
          <label className="text-xs font-medium text-muted-foreground">Data final<input type="date" value={dataFim} onChange={event => setDataFim(event.target.value)} className="mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm" /></label>
          <div className="flex items-end"><Button variant="outline" onClick={clearFilters}>Limpar filtros</Button></div>
        </CardContent>
      </Card>

      {view === "CLIENTE" ? (
        <>
          {clientQuery.isLoading && <p className="py-10 text-center text-sm text-muted-foreground">Carregando histórico do cliente...</p>}
          {clientData && <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Metric label="Último romaneio" value={clientData.ultimoEnvio?.numero ?? "—"} hint={clientData.ultimoEnvio ? `${date(clientData.ultimoEnvio.dataEnvio)} · ${period(clientData.ultimoEnvio.periodoMes, clientData.ultimoEnvio.periodoAno)}` : "Sem expedições no recorte"} />
              <Metric label="Falecidos no último envio" value={number(clientData.ultimoEnvio?.quantidadeFalecidos)} hint={clientData.ultimoEnvio?.dadosIndividuaisDisponiveis ? "Relação individual identificada" : "Sem relação individual disponível"} />
              <Metric label="Média de produção" value={clientData.ultimoEnvio?.tempoMedioProducaoDias === null || clientData.ultimoEnvio?.tempoMedioProducaoDias === undefined ? "—" : `${number(clientData.ultimoEnvio.tempoMedioProducaoDias)} dias`} hint="Somente cadastro → envio identificado" />
              <Metric label="Placas enviadas no período" value={number(clientData.totalPlacasPeriodo)} hint={`${number(clientData.totalRomaneiosPeriodo)} romaneio(s)`} />
            </div>

            {clientData.ultimoEnvio && <Card><CardHeader><CardTitle>Último envio · romaneio {clientData.ultimoEnvio.numero}</CardTitle><p className="text-sm text-muted-foreground">Cliente: {clientData.cliente} · Envio: {date(clientData.ultimoEnvio.dataEnvio)} · Situação do vínculo: {clientData.ultimoEnvio.status === "conferencia" ? "conferência necessária" : "identificado"}</p></CardHeader><CardContent><div className="mb-4 grid gap-3 sm:grid-cols-3"><Metric label="Data do envio" value={date(clientData.ultimoEnvio.dataEnvio)} /><Metric label="Quantidade de placas" value={number(clientData.ultimoEnvio.quantidadePlacas)} /><Metric label="Tempo médio" value={clientData.ultimoEnvio.tempoMedioProducaoDias === null ? "—" : `${number(clientData.ultimoEnvio.tempoMedioProducaoDias)} dias`} /></div>{clientData.ultimoEnvio.falecidos.length ? <div className="overflow-x-auto rounded-lg border"><table className="w-full min-w-[920px] text-sm"><thead className="bg-muted/60"><tr>{["Falecido", "Tipo", "Medida", "Cadastro", "Envio", "Tempo", "Vínculo"].map(label => <th key={label} className="px-3 py-3 text-left text-xs uppercase text-muted-foreground">{label}</th>)}</tr></thead><tbody>{clientData.ultimoEnvio.falecidos.map(record => <tr key={record.id} className="border-t"><td className="px-3 py-3 font-medium">{record.nomeFalecido}</td><td className="px-3 py-3">{record.tipoPlaca ?? "—"}</td><td className="px-3 py-3">{record.medidaPlaca ?? "—"}</td><td className="px-3 py-3">{date(record.dataCadastro)}</td><td className="px-3 py-3">{date(record.dataEnvio)}</td><td className="px-3 py-3">{record.tempoProducaoDias === null ? "—" : `${number(record.tempoProducaoDias)} dias`}</td><td className="px-3 py-3">{record.divergenciaCliente ? <StatusBadge status="CONFERENCIA" /> : "Confirmado"}</td></tr>)}</tbody></table></div> : <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">Este romaneio tem totais agregados, mas não possui relação individual de falecidos. Nenhum nome foi inventado pelo sistema.</p>}</CardContent></Card>}

            {clientData.avisoDadosLegados && <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 text-sm text-muted-foreground"><strong className="text-foreground">Atenção aos dados legados:</strong> {clientData.avisoDadosLegados}</div>}
            <Card><CardHeader><CardTitle>Histórico completo de romaneios</CardTitle></CardHeader><CardContent><div className="overflow-x-auto rounded-lg border"><table className="w-full min-w-[980px] text-sm"><thead className="bg-muted/60"><tr>{["Romaneio", "Data envio", "Período", "Cliente", "Placas", "Falecidos", "Média produção", "Vínculo"].map(label => <th key={label} className="px-3 py-3 text-left text-xs uppercase text-muted-foreground">{label}</th>)}</tr></thead><tbody>{clientData.historico.map((item, index) => <tr key={`${item.numero}-${item.periodoAno}-${item.periodoMes}-${index}`} className="border-t"><td className="px-3 py-3 font-medium">{item.numero}</td><td className="px-3 py-3">{date(item.dataEnvio)}</td><td className="px-3 py-3">{period(item.periodoMes, item.periodoAno)}</td><td className="px-3 py-3">{item.cliente}</td><td className="px-3 py-3">{number(item.quantidadePlacas)}</td><td className="px-3 py-3">{number(item.quantidadeFalecidos)}</td><td className="px-3 py-3">{item.tempoMedioProducaoDias === null ? "—" : `${number(item.tempoMedioProducaoDias)} dias`}</td><td className="px-3 py-3">{item.status === "conferencia" ? <StatusBadge status="CONFERENCIA" /> : item.legado ? "Legado agregado" : "Identificado"}</td></tr>)}</tbody></table></div></CardContent></Card>
          </>}
          {!clientQuery.isLoading && !clientData && cliente && <p className="py-10 text-center text-sm text-muted-foreground">Não foi possível carregar os dados deste cliente.</p>}
        </>
      ) : (
        <>
          {deadlineQuery.isLoading && <p className="py-10 text-center text-sm text-muted-foreground">Carregando prazos individuais...</p>}
          {deadlineData && <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"><Metric label="Total" value={number(deadlineData.resumo.total)} /><Metric label="Atrasados" value={number(deadlineData.resumo.atrasados)} /><Metric label="Próximos do vencimento" value={number(deadlineData.resumo.proximosVencimento)} /><Metric label="Aguardando envio" value={number(deadlineData.resumo.aguardandoEnvio)} /><Metric label="Já enviados" value={number(deadlineData.resumo.enviados)} /></div>
            <Card><CardHeader><CardTitle>Todos os falecidos cadastrados</CardTitle><p className="text-sm text-muted-foreground">O prazo de cada linha começa na sua própria data de cadastro e não é reiniciado por novos romaneios do mesmo cliente.</p></CardHeader><CardContent><div className="overflow-x-auto rounded-lg border"><table className="w-full min-w-[1500px] text-sm"><thead className="bg-muted/60"><tr>{["Falecido", "Cliente", "Cadastro", "Prazo", "Data limite", "Dias transcorridos", "Dias restantes", "Envio", "Romaneio", "Situação", "Vínculo"].map(label => <th key={label} className="px-3 py-3 text-left text-xs uppercase text-muted-foreground">{label}</th>)}</tr></thead><tbody>{deadlineData.registros.map(record => <tr key={record.id} className="border-t"><td className="px-3 py-3 font-medium">{record.nomeFalecido}</td><td className="px-3 py-3">{record.cliente}</td><td className="px-3 py-3">{date(record.dataCadastro)}</td><td className="px-3 py-3">{number(record.prazoDias)} dias</td><td className="px-3 py-3">{date(record.dataLimite)}</td><td className="px-3 py-3">{record.diasTranscorridos === null ? "—" : number(record.diasTranscorridos)}</td><td className="px-3 py-3">{record.diasRestantes === null ? "—" : number(record.diasRestantes)}</td><td className="px-3 py-3">{date(record.dataEnvio)}</td><td className="px-3 py-3">{record.numeroRomaneio ?? "—"}</td><td className="px-3 py-3"><StatusBadge status={record.situacao} /></td><td className="px-3 py-3">{record.divergenciaCliente || record.vinculoStatus === "conferencia" ? <StatusBadge status="CONFERENCIA" /> : "Confirmado"}</td></tr>)}</tbody></table></div>{!deadlineData.registros.length && <p className="p-8 text-center text-sm text-muted-foreground">Nenhum falecido corresponde aos filtros atuais.</p>}</CardContent></Card>
            {deadlineData.resumo.divergencias > 0 && <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 text-sm text-muted-foreground"><strong className="text-foreground">Conferência necessária:</strong> {deadlineData.resumo.divergencias} registro(s) têm divergência entre cliente da produção e destinatário do romaneio. O sistema não atualizou o vínculo automaticamente.</div>}
          </>}
        </>
      )}
    </section>
  );
}
