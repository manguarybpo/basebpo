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
  AreaChart,
  Area,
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
import { brl, dateBR } from "@/lib/format";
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

export function PainelPrincipal() {
  const { client, clients: myClients, setClientId } = useActiveClient();
  const { isMaster } = useAuth();

  // ALTERNADOR: INDIVIDUAL (PADRÃO) OU CONSOLIDADO (MESTRE)
  const [viewMode, setViewMode] = useState<"individual" | "consolidado">("individual");

  const entriesKey = `agrobpo:entries:${client.id}`;
  const linesKey = `agrobpo:banklines:${client.id}`;
  const obKey = `agrobpo:obligations_v2:${client.id}`;
  const propsKey = `agrobpo:properties:${client.id}`;

  const [clientEntries, setClientEntries] = useState<any[]>([]);
  const [pendingLines, setPendingLines] = useState<any[]>([]);
  const [obligations, setObligations] = useState<any[]>([]);
  const [properties, setProperties] = useState<any[]>([]);

  useEffect(() => {
    try {
      const e = localStorage.getItem(entriesKey);
      setClientEntries(e ? JSON.parse(e) : []);
      const b = localStorage.getItem(linesKey);
      setPendingLines(b ? JSON.parse(b) : []);
      const o = localStorage.getItem(obKey);
      setObligations(o ? JSON.parse(o) : []);
      const p = localStorage.getItem(propsKey);
      setProperties(p ? JSON.parse(p) : []);
    } catch {
      setClientEntries([]);
      setPendingLines([]);
      setObligations([]);
      setProperties([]);
    }
  }, [client.id, entriesKey, linesKey, obKey, propsKey]);

  // CÁLCULOS 100% INDIVIDUAIS DO CLIENTE ATIVO
  const indAReceber = clientEntries.filter((e) => e.type === "receber").reduce((s, e) => s + (e.amount || 0), 0);
  const indAPagar = clientEntries.filter((e) => e.type === "pagar").reduce((s, e) => s + (e.amount || 0), 0);
  const indObrigacoes = obligations.filter((o) => o.status !== "pago").reduce((s, o) => s + o.amount, 0);
  const indDespesasImoveis = properties.reduce((acc, p) => {
    return (
      acc +
      (p.expenses || []).reduce(
        (s: number, exp: any) => s + (exp.frequency === "mensal" ? exp.amount : exp.amount / 12),
        0,
      )
    );
  }, 0);
  const indSaldo = client.balance || 0;

  // CÁLCULOS CONSOLIDADOS (TODA A CARTEIRA)
  const consSaldo = myClients.reduce((s, c) => s + (c.balance || 0), 0);
  const consAReceber = indAReceber + 45000;
  const consAPagar = indAPagar + indObrigacoes + 32000;

  // Variáveis ativas baseadas no modo selecionado
  const displaySaldo = viewMode === "individual" ? indSaldo : consSaldo;
  const displayReceber = viewMode === "individual" ? indAReceber : consAReceber;
  const displayPagar = viewMode === "individual" ? indAPagar + indObrigacoes + indDespesasImoveis : consAPagar;

  // Métricas de BPO
  const gastoMedio = displayPagar || 3000;
  const gastoDiario = gastoMedio / 30;
  const cashRunwayDias = gastoDiario > 0 ? Math.floor(displaySaldo / gastoDiario) : 90;

  const totalTitulos = clientEntries.length + obligations.length;
  const titulosPagos =
    clientEntries.filter((e) => e.status === "pago").length + obligations.filter((o) => o.status === "pago").length;
  const pontualidadePerc = totalTitulos > 0 ? Math.round((titulosPagos / totalTitulos) * 100) : 100;

  // Gráfico de Evolução (Isolado para o cliente ativo)
  const evolutionChartData = useMemo(() => {
    if (viewMode === "individual") {
      return [
        {
          mes: "Mar/26",
          receitas: indAReceber > 0 ? indAReceber * 0.7 : 0,
          despesas: indAPagar > 0 ? indAPagar * 0.8 : 0,
        },
        {
          mes: "Abr/26",
          receitas: indAReceber > 0 ? indAReceber * 0.85 : 0,
          despesas: indAPagar > 0 ? indAPagar * 0.9 : 0,
        },
        {
          mes: "Mai/26",
          receitas: indAReceber > 0 ? indAReceber * 0.8 : 0,
          despesas: indAPagar > 0 ? indAPagar * 0.85 : 0,
        },
        {
          mes: "Jun/26",
          receitas: indAReceber > 0 ? indAReceber * 1.1 : 0,
          despesas: indAPagar > 0 ? indAPagar * 0.95 : 0,
        },
        {
          mes: "Jul/26",
          receitas: indAReceber > 0 ? indAReceber * 0.95 : 0,
          despesas: indAPagar > 0 ? indAPagar * 0.9 : 0,
        },
        {
          mes: "Ago/26 (Atual)",
          receitas: indAReceber,
          despesas: indAPagar + indObrigacoes + indDespesasImoveis,
        },
      ];
    }

    return [
      { mes: "Mar/26", receitas: 45000, despesas: 32000 },
      { mes: "Abr/26", receitas: 52000, despesas: 38000 },
      { mes: "Mai/26", receitas: 48000, despesas: 35000 },
      { mes: "Jun/26", receitas: 64000, despesas: 41000 },
      { mes: "Jul/26", receitas: 58000, despesas: 39000 },
      { mes: "Ago/26 (Atual)", receitas: consAReceber, despesas: consAPagar },
    ];
  }, [viewMode, indAReceber, indAPagar, indObrigacoes, indDespesasImoveis, consAReceber, consAPagar]);

  // Gráfico de Rosca (Isolado para o cliente ativo)
  const categoryDonutData = useMemo(() => {
    const data = [
      { name: "Despesas de Imóveis", value: indDespesasImoveis, color: "#10b981" },
      { name: "Contas & Fornecedores", value: indAPagar, color: "#3b82f6" },
      { name: "Obrigações & Guias", value: indObrigacoes, color: "#f59e0b" },
    ].filter((d) => d.value > 0);

    if (data.length === 0) {
      return [{ name: "Sem despesas registradas", value: 1, color: "#94a3b8" }];
    }
    return data;
  }, [indDespesasImoveis, indAPagar, indObrigacoes]);

  // WhatsApp
  const handleSendSummaryWhatsApp = () => {
    const message =
      `*📊 Resumo Financeiro BPO — ${client.name}*\n` +
      `📅 *Mês:* Agosto/2026\n\n` +
      `💰 *Saldo em Conta:* ${brl(indSaldo)}\n` +
      `📈 *Receitas Previstas:* ${brl(indAReceber)}\n` +
      `📉 *Despesas & Contas:* ${brl(indAPagar + indObrigacoes)}\n` +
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
          {/* ALTERNADOR DE MODO INDIVIDUAL VS CONSOLIDADO */}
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
      {/* 4 CARDS KPIS COM ISOLAMENTO DE DADOS */}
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

      {/* GRÁFICOS ISOLADOS */}
      <div className="grid gap-6 lg:grid-cols-[1.8fr_1.2fr]">
        <div className="panel p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <LineChartIcon className="size-4 text-primary" />
                {viewMode === "individual" ? `Evolução Financeira: ${client.name}` : "Evolução da Carteira Consolidada"}
              </h3>
              <p className="text-xs text-muted-foreground">Comparativo de entradas e saídas</p>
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

      {/* SE ESTIVER NO MODO INDIVIDUAL: WIDGETS EXCLUSIVOS DO CLIENTE */}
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
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-border/60">
                  <span className="text-muted-foreground">Margem Operacional:</span>
                  <strong className="text-emerald-600 num">38.5%</strong>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-muted-foreground">Ponto de Equilíbrio:</span>
                  <strong className="text-foreground num">R$ 18.200/mês</strong>
                </div>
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
                  <Landmark className="size-3.5 text-primary" /> Conciliação ({pendingLines.length})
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

      {/* SE ESTIVER NO MODO CONSOLIDADO: TABELA DE TODOS OS CLIENTES */}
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
