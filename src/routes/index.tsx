import { useState, useMemo, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  DollarSign,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Globe,
  Landmark,
  Layers,
  LineChart as LineChartIcon,
  MessageCircle,
  PieChart as PieChartIcon,
  Plus,
  Receipt,
  Share2,
  ShieldCheck,
  Sparkles,
  Sprout,
  TrendingDown,
  TrendingUp,
  User,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from "recharts";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { useActiveClient } from "@/context/client-context";
import { useAuth } from "@/context/auth-context";
import { useOperacoes } from "@/context/operacoes-context";
import { brl } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { segments } from "@/lib/segments";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Cockpit Financeiro — BPO Flow" },
      {
        name: "description",
        content: "Painel financeiro com alternância entre visão individual e carteira consolidada.",
      },
    ],
  }),
  component: PainelPrincipal,
});

// Lê os lançamentos/imóveis salvos de UM cliente específico no localStorage.
// (Continua localStorage por enquanto — é a mesma fonte que Lançamentos/Conciliação usam hoje.
// Quando migrarmos "financial_entries" para o Supabase, esta função vira uma query só.)
function loadClientList<T>(keyPrefix: string, clientId: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(`${keyPrefix}${clientId}`);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

// Mesma coisa, mas agregando vários clientes — usado no modo Consolidado.
function loadAllClientsList<T>(keyPrefix: string, clientIds: string[]): T[] {
  const all: T[] = [];
  clientIds.forEach((id) => all.push(...loadClientList<T>(keyPrefix, id)));
  return all;
}

const MONTH_KEYS = ["2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08"];
const MONTH_LABELS: Record<string, string> = {
  "2026-03": "Mar/26",
  "2026-04": "Abr/26",
  "2026-05": "Mai/26",
  "2026-06": "Jun/26",
  "2026-07": "Jul/26",
  "2026-08": "Ago/26 (Atual)",
};

function competenceToKey(competence: string | undefined): string {
  if (typeof competence !== "string") return "";
  const [mm, yyyy] = competence.split("/");
  return mm && yyyy ? `${yyyy}-${mm}` : "";
}

// Monta a série mensal REAL (entradas/saídas de fato lançadas naquele mês),
// em vez de estimar o passado multiplicando o total atual por fatores arbitrários.
function buildMonthlySeries(entries: any[], obligationsForScope: { competence?: string; amount: number }[]) {
  return MONTH_KEYS.map((key) => {
    const monthEntries = entries.filter((e) => typeof e.due === "string" && e.due.slice(0, 7) === key);
    const receitas = monthEntries.filter((e) => e.type === "receber").reduce((s, e) => s + (e.amount || 0), 0);
    const despesasLancamentos = monthEntries.filter((e) => e.type === "pagar").reduce((s, e) => s + (e.amount || 0), 0);
    const despesasObrigacoes = obligationsForScope
      .filter((o) => competenceToKey(o.competence) === key)
      .reduce((s, o) => s + (o.amount || 0), 0);

    return { mes: MONTH_LABELS[key], receitas, despesas: despesasLancamentos + despesasObrigacoes };
  });
}

export function PainelPrincipal() {
  const { client, clients: myClients, setClientId } = useActiveClient();
  const { isMaster } = useAuth();
  const { obligations } = useOperacoes(); // fonte real (Supabase), a mesma que a tela de Obrigações usa

  const [viewMode, setViewMode] = useState<"individual" | "consolidado">("individual");

  const [clientEntries, setClientEntries] = useState<any[]>([]);
  const [properties, setProperties] = useState<any[]>([]);

  useEffect(() => {
    setClientEntries(loadClientList("agrobpo:entries:", client.id));
    setProperties(loadClientList("agrobpo:properties:", client.id));
  }, [client.id]);

  const allClientIds = useMemo(() => myClients.map((c) => c.id), [myClients]);
  const allEntries = useMemo(() => loadAllClientsList<any>("agrobpo:entries:", allClientIds), [allClientIds]);
  const allProperties = useMemo(() => loadAllClientsList<any>("agrobpo:properties:", allClientIds), [allClientIds]);

  const propertyExpenseTotal = (props: any[]) =>
    props.reduce(
      (acc, p) =>
        acc +
        (p.expenses || []).reduce(
          (s: number, exp: any) => s + (exp.frequency === "mensal" ? exp.amount : exp.amount / 12),
          0,
        ),
      0,
    );

  // ---------- INDIVIDUAL (cliente ativo) — 100% real ----------
  const indObligations = obligations.filter((o) => o.clientId === client.id);
  const indAReceber = clientEntries.filter((e) => e.type === "receber").reduce((s, e) => s + (e.amount || 0), 0);
  const indAPagarLancamentos = clientEntries.filter((e) => e.type === "pagar").reduce((s, e) => s + (e.amount || 0), 0);
  const indObrigacoesAbertas = indObligations.filter((o) => o.status !== "pago").reduce((s, o) => s + o.amount, 0);
  const indDespesasImoveis = propertyExpenseTotal(properties);
  const indSaldo = client.balance || 0;
  const indAPagar = indAPagarLancamentos + indObrigacoesAbertas + indDespesasImoveis;

  // ---------- CONSOLIDADO (toda a carteira) — agregado real, sem números fixos ----------
  const consSaldo = myClients.reduce((s, c) => s + (c.balance || 0), 0);
  const consAReceber = allEntries.filter((e) => e.type === "receber").reduce((s, e) => s + (e.amount || 0), 0);
  const consAPagarLancamentos = allEntries.filter((e) => e.type === "pagar").reduce((s, e) => s + (e.amount || 0), 0);
  const consObrigacoesAbertas = obligations.filter((o) => o.status !== "pago").reduce((s, o) => s + o.amount, 0);
  const consDespesasImoveis = propertyExpenseTotal(allProperties);
  const consAPagar = consAPagarLancamentos + consObrigacoesAbertas + consDespesasImoveis;

  const displaySaldo = viewMode === "individual" ? indSaldo : consSaldo;
  const displayReceber = viewMode === "individual" ? indAReceber : consAReceber;
  const displayPagar = viewMode === "individual" ? indAPagar : consAPagar;

  const gastoMedio = displayPagar || 3000;
  const gastoDiario = gastoMedio / 30;
  const cashRunwayDias = gastoDiario > 0 ? Math.floor(displaySaldo / gastoDiario) : 90;

  const evolutionChartData = useMemo(() => {
    if (viewMode === "individual") return buildMonthlySeries(clientEntries, indObligations);
    return buildMonthlySeries(allEntries, obligations);
  }, [viewMode, clientEntries, indObligations, allEntries, obligations]);

  const categoryDonutData = useMemo(() => {
    const data = [
      { name: "Despesas de Imóveis", value: indDespesasImoveis, color: "#10b981" },
      { name: "Contas & Fornecedores", value: indAPagarLancamentos, color: "#3b82f6" },
      { name: "Obrigações & Guias", value: indObrigacoesAbertas, color: "#f59e0b" },
    ].filter((d) => d.value > 0);

    if (data.length === 0) {
      return [{ name: "Sem despesas registradas", value: 1, color: "#94a3b8" }];
    }
    return data;
  }, [indDespesasImoveis, indAPagarLancamentos, indObrigacoesAbertas]);

  const pendingReconciliation = clientEntries.filter((e) => !e.isReconciled).length;

  const handleSendSummaryWhatsApp = () => {
    const message =
      `*📊 Resumo Financeiro BPO — ${client.name}*\n` +
      `📅 *Mês:* Agosto/2026\n\n` +
      `💰 *Saldo em Conta:* ${brl(indSaldo)}\n` +
      `📈 *Receitas Previstas:* ${brl(indAReceber)}\n` +
      `📉 *Despesas & Contas:* ${brl(indAPagarLancamentos + indObrigacoesAbertas)}\n` +
      `🏢 *Despesas de Imóveis:* ${brl(indDespesasImoveis)}\n` +
      `⏱️ *Autonomia:* ${cashRunwayDias} dias\n\n` +
      `_Relatório gerado pelo seu operador BPO Flow._`;

    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank");
    toast.success("Resumo pronto para envio no WhatsApp!");
  };

  return (
    <AppShell
      title={viewMode === "individual" ? `Cockpit: ${client.name}` : "Cockpit Consolidado da Carteira"}
      subtitle={
        viewMode === "individual"
          ? `Dados exclusivos de ${client.name} (${client.city}) · Segmento: ${segments[client.segment]?.label}`
          : `Visão geral de todos os ${myClients.length} clientes da carteira BPO`
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-border bg-secondary/40 p-1">
            <Button
              size="sm"
              variant={viewMode === "individual" ? "default" : "ghost"}
              onClick={() => setViewMode("individual")}
              className={`h-8 text-xs gap-1.5 ${viewMode === "individual" ? "bg-primary text-primary-foreground font-bold shadow-sm" : "text-muted-foreground"}`}
            >
              <User className="size-3.5" /> Cliente Individual
            </Button>

            {isMaster && (
              <Button
                size="sm"
                variant={viewMode === "consolidado" ? "default" : "ghost"}
                onClick={() => setViewMode("consolidado")}
                className={`h-8 text-xs gap-1.5 ${viewMode === "consolidado" ? "bg-primary text-primary-foreground font-bold shadow-sm" : "text-muted-foreground"}`}
              >
                <Globe className="size-3.5" /> Carteira Consolidada ({myClients.length})
              </Button>
            )}
          </div>

          {viewMode === "individual" && (
            <Button
              size="sm"
              onClick={handleSendSummaryWhatsApp}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-8 text-xs gap-1.5"
            >
              <MessageCircle className="size-3.5" /> WhatsApp
            </Button>
          )}
        </div>
      }
    >
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={Wallet}
          label="Saldo em Caixa"
          value={brl(displaySaldo)}
          hint={viewMode === "individual" ? `Conta corrente de ${client.name}` : "Soma de todos os clientes"}
          tone="primary"
        />
        <KpiCard
          icon={TrendingUp}
          label="Receitas Previstas"
          value={brl(displayReceber)}
          hint={
            viewMode === "individual"
              ? `${clientEntries.filter((e) => e.type === "receber").length} entradas do cliente`
              : "Total a receber da carteira"
          }
          tone="success"
        />
        <KpiCard
          icon={CalendarClock}
          label="Contas & Obrigações"
          value={brl(displayPagar)}
          hint={viewMode === "individual" ? "Compromissos deste cliente" : "Total a pagar da carteira"}
          tone="warning"
        />
        <KpiCard
          icon={Zap}
          label="Autonomia (Runway)"
          value={`${cashRunwayDias} Dias`}
          hint={`Gasto médio: ${brl(gastoDiario)}/dia`}
          tone={cashRunwayDias < 30 ? "destructive" : "primary"}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.8fr_1.2fr]">
        <div className="panel p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <LineChartIcon className="size-4 text-primary" />
                {viewMode === "individual" ? `Evolução Financeira: ${client.name}` : "Evolução da Carteira Consolidada"}
              </h3>
              <p className="text-xs text-muted-foreground">Lançamentos e obrigações reais, mês a mês</p>
            </div>
            <Badge variant="outline" className="text-[10px] border-primary/30 text-primary">
              {viewMode === "individual" ? "Cliente Ativo" : "Carteira Global"}
            </Badge>
          </div>

          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={evolutionChartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="mes" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(val) => `R$${val / 1000}k`} />
                <Tooltip
                  formatter={(val: any) => [brl(Number(val)), ""]}
                  contentStyle={{
                    backgroundColor: "rgba(15, 23, 42, 0.95)",
                    borderRadius: "8px",
                    border: "none",
                    color: "#fff",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "10px" }} />
                <Bar dataKey="receitas" name="Receitas (+)" fill="#10b981" radius={4} />
                <Bar dataKey="despesas" name="Despesas (-)" fill="#ef4444" radius={4} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <PieChartIcon className="size-4 text-amber-500" /> Distribuição de Custos
              </h3>
              <p className="text-xs text-muted-foreground">Gastos de {client.name}</p>
            </div>
          </div>

          <div className="h-56 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryDonutData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {categoryDonutData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: any) => [brl(Number(val)), ""]}
                  contentStyle={{
                    backgroundColor: "rgba(15, 23, 42, 0.95)",
                    borderRadius: "8px",
                    border: "none",
                    color: "#fff",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-border/60">
            {categoryDonutData.map((c) => (
              <div key={c.name} className="flex items-center gap-2">
                <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                <span className="truncate text-muted-foreground">{c.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {viewMode === "individual" && (
        <section className="grid gap-6 lg:grid-cols-3">
          {client.segment === "pessoal" ? (
            <div className="panel p-5 space-y-3 border-l-4 border-emerald-500">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Regra Orçamentária 50/30/20
                </h4>
                <Badge variant="outline" className="text-[9px] text-emerald-600 border-emerald-500/30">
                  Finanças Pessoais
                </Badge>
              </div>
              <div className="space-y-2 text-xs">
                <div>
                  <div className="flex justify-between font-medium">
                    <span>Necessidades (50%)</span>
                    <span>52%</span>
                  </div>
                  <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden mt-1">
                    <div className="h-full bg-emerald-500 w-[52%]" />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between font-medium">
                    <span>Estilo de Vida (30%)</span>
                    <span>28%</span>
                  </div>
                  <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden mt-1">
                    <div className="h-full bg-amber-500 w-[28%]" />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between font-medium">
                    <span>Reserva / Aportes (20%)</span>
                    <span>20%</span>
                  </div>
                  <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden mt-1">
                    <div className="h-full bg-blue-500 w-[20%]" />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="panel p-5 space-y-3 border-l-4 border-blue-500">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">Eficiência Operacional</h4>
                <Badge variant="outline" className="text-[9px] text-blue-600 border-blue-500/30">
                  {segments[client.segment]?.label}
                </Badge>
              </div>
              <div className="space-y-2 text-xs text-center py-2 text-muted-foreground">
                Métricas de margem e ponto de equilíbrio exigem custo fixo/variável cadastrado — ainda não temos essa
                separação nos dados. Assim que o Plano de Contas (DRE) tiver essa classificação, este card passa a
                mostrar números reais em vez de ficar oculto.
              </div>
            </div>
          )}

          <div className="panel p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Patrimônio de {client.name}
              </h4>
              <Link to="/imoveis" className="text-[10px] text-primary hover:underline font-bold">
                Ver imóveis →
              </Link>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-border/60">
                <span className="text-muted-foreground">Imóveis Vinculados:</span>
                <strong className="text-foreground">{properties.length} unidades</strong>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-muted-foreground">Despesas Fixas de Imóveis:</span>
                <strong className="text-destructive num">{brl(indDespesasImoveis)}/mês</strong>
              </div>
            </div>
          </div>

          <div className="panel p-5 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">Ações de {client.name}</h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <Link to="/conciliacao" className="w-full">
                <Button size="sm" variant="outline" className="w-full justify-start text-xs h-9 gap-1.5">
                  <Landmark className="size-3.5 text-primary" /> Conciliação ({pendingReconciliation})
                </Button>
              </Link>
              <Link to="/documentos" className="w-full">
                <Button size="sm" variant="outline" className="w-full justify-start text-xs h-9 gap-1.5">
                  <Sparkles className="size-3.5 text-amber-500" /> Leitor IA
                </Button>
              </Link>
              <Link to="/fluxo-de-caixa" className="w-full">
                <Button size="sm" variant="outline" className="w-full justify-start text-xs h-9 gap-1.5">
                  <LineChartIcon className="size-3.5 text-blue-500" /> Fluxo Caixa
                </Button>
              </Link>
              <Link to="/dre" className="w-full">
                <Button size="sm" variant="outline" className="w-full justify-start text-xs h-9 gap-1.5">
                  <FileText className="size-3.5 text-emerald-500" /> Ver DRE
                </Button>
              </Link>
            </div>
          </div>
        </section>
      )}

      {viewMode === "consolidado" && isMaster && (
        <div className="panel p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h3 className="text-sm font-bold text-foreground">Todos os Clientes da Carteira BPO</h3>
              <p className="text-xs text-muted-foreground">
                Saldo Total em Carteira: <strong className="text-emerald-600 num">{brl(consSaldo)}</strong>
              </p>
            </div>
            <Badge variant="outline" className="text-xs">
              {myClients.length} Clientes Ativos
            </Badge>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead>Documento</TableHead>
                <TableHead>Segmento</TableHead>
                <TableHead className="text-right">Saldo em Caixa</TableHead>
                <TableHead className="text-right">Ação</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {myClients.map((c) => (
                <TableRow key={c.id} className={c.id === client.id ? "bg-secondary/40 font-medium" : ""}>
                  <TableCell className="font-medium">
                    {c.name}
                    {c.id === client.id && (
                      <Badge variant="outline" className="ml-2 border-primary text-primary text-[9px]">
                        Ativo
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="num text-xs text-muted-foreground">{c.doc || "—"}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="text-xs">
                      {segments[c.segment]?.label}
                    </Badge>
                  </TableCell>
                  <TableCell className="num text-right font-bold">{brl(c.balance || 0)}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant={c.id === client.id ? "secondary" : "outline"}
                      onClick={() => {
                        setClientId(c.id);
                        setViewMode("individual");
                      }}
                    >
                      {c.id === client.id ? "Operando" : "Acessar"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </AppShell>
  );
}

function KpiCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = "primary",
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  hint: string;
  tone?: "primary" | "success" | "warning" | "destructive";
}) {
  const tones = {
    primary: "text-primary bg-primary/10",
    success: "text-emerald-600 bg-emerald-500/10",
    warning: "text-amber-600 bg-amber-500/10",
    destructive: "text-destructive bg-destructive/10",
  } as const;

  const toneClass = tones[tone] || tones.primary;

  return (
    <div className="panel p-5 space-y-2 border border-border bg-card shadow-sm hover:border-primary/40 transition-all">
      <div className="flex items-center justify-between">
        <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">{label}</p>
        <span className={"rounded-md p-1.5 " + toneClass}>
          <Icon className="size-4" />
        </span>
      </div>
      <p className="num text-2xl font-bold text-foreground">{value}</p>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}
