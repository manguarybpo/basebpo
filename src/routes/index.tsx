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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { segments } from "@/lib/segments";
import { openWhatsApp } from "@/lib/whatsapp";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Cockpit Financeiro Executivo — BPO Flow" },
      {
        name: "description",
        content: "Painel executivo com gráficos interativos, fluxo de caixa e inteligência de BPO.",
      },
    ],
  }),
  component: PainelPrincipal,
});

export function PainelPrincipal() {
  const { client, clients: myClients, setClientId } = useActiveClient();
  const { isMaster } = useAuth();

  const entriesKey = `agrobpo:entries:${client.id}`;
  const linesKey = `agrobpo:banklines:${client.id}`;
  const obKey = `agrobpo:obligations:${client.id}`;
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

  // Cálculos Financeiros
  const aReceber = clientEntries.filter((e) => e.type === "receber").reduce((s, e) => s + (e.amount || 0), 0);
  const aPagar = clientEntries.filter((e) => e.type === "pagar").reduce((s, e) => s + (e.amount || 0), 0);
  const totalObrigacoesAberto = obligations.filter((o) => o.status !== "pago").reduce((s, o) => s + o.amount, 0);
  const despesasImoveisMes = properties.reduce((acc, p) => {
    return (
      acc +
      (p.expenses || []).reduce(
        (s: number, exp: any) => s + (exp.frequency === "mensal" ? exp.amount : exp.amount / 12),
        0,
      )
    );
  }, 0);

  const saldoDisponivel = client.balance || 0;
  const consolidadoCarteira = myClients.reduce((s, c) => s + (c.balance || 0), 0);

  // Métricas Avançadas de BPO
  const gastoMedioMensal = aPagar + totalObrigacoesAberto + despesasImoveisMes || 3000;
  const gastoDiario = gastoMedioMensal / 30;
  const cashRunwayDias = gastoDiario > 0 ? Math.floor(saldoDisponivel / gastoDiario) : 90;

  const totalTitulos = clientEntries.length + obligations.length;
  const titulosPagos =
    clientEntries.filter((e) => e.status === "pago").length + obligations.filter((o) => o.status === "pago").length;
  const pontualidadePerc = totalTitulos > 0 ? Math.round((titulosPagos / totalTitulos) * 100) : 100;

  // Dados para o Gráfico de Evolução Mensal (Recharts)
  const evolutionChartData = useMemo(() => {
    return [
      { mes: "Mar/26", receitas: 18500, despesas: 14200, saldo: 4300 },
      { mes: "Abr/26", receitas: 22400, despesas: 16800, saldo: 9900 },
      { mes: "Mai/26", receitas: 19800, despesas: 15300, saldo: 14400 },
      { mes: "Jun/26", receitas: 28500, despesas: 19200, saldo: 23700 },
      { mes: "Jul/26", receitas: 24200, despesas: 18100, saldo: 29800 },
      {
        mes: "Ago/26 (Atual)",
        receitas: aReceber > 0 ? aReceber : 31500,
        despesas:
          aPagar + totalObrigacoesAberto + despesasImoveisMes > 0
            ? aPagar + totalObrigacoesAberto + despesasImoveisMes
            : 21400,
        saldo: saldoDisponivel > 0 ? saldoDisponivel : 39900,
      },
    ];
  }, [aReceber, aPagar, totalObrigacoesAberto, despesasImoveisMes, saldoDisponivel]);

  // Dados para o Gráfico de Rosca (Distribuição de Custos)
  const categoryDonutData = useMemo(() => {
    const defaultData = [
      { name: "Moradia & Imóveis", value: despesasImoveisMes || 2800, color: "#10b981" },
      { name: "Fornecedores & Insumos", value: aPagar || 3400, color: "#3b82f6" },
      { name: "Tributos & Guias", value: totalObrigacoesAberto || 1200, color: "#f59e0b" },
      { name: "Operacional & Geral", value: 1800, color: "#8b5cf6" },
    ];
    return defaultData.filter((d) => d.value > 0);
  }, [despesasImoveisMes, aPagar, totalObrigacoesAberto]);

  // Envio de Resumo Executivo no WhatsApp
  const handleSendSummaryWhatsApp = () => {
    const message =
      `*📊 Resumo Executivo BPO Flow — ${client.name}*\n` +
      `📅 *Mês de Referência:* Agosto/2026\n\n` +
      `💰 *Saldo Disponível:* ${brl(saldoDisponivel)}\n` +
      `📈 *Receitas Previstas:* ${brl(aReceber)}\n` +
      `📉 *Contas & Obrigações:* ${brl(aPagar + totalObrigacoesAberto)}\n` +
      `🏢 *Despesas de Imóveis:* ${brl(despesasImoveisMes)}\n` +
      `⏱️ *Autonomia de Caixa:* ${cashRunwayDias} dias\n` +
      `✅ *Pontualidade de Pagamentos:* ${pontualidadePerc}%\n\n` +
      `_Relatório gerado pelo seu operador BPO Financeiro._`;

    const url = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank");
    toast.success("Resumo pronto para envio no WhatsApp!");
  };

  return (
    <AppShell
      title="Cockpit Financeiro Executivo"
      subtitle={`Visão analítica, projeções e saúde operacional de ${client.name}`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {/* BOTÃO ENVIAR RESUMO NO WHATSAPP */}
          <Button
            size="sm"
            onClick={handleSendSummaryWhatsApp}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-1.5"
            title="Enviar resumo do mês no WhatsApp do cliente"
          >
            <MessageCircle className="size-3.5" /> Enviar Resumo WhatsApp
          </Button>

          <Link to="/conciliacao">
            <Button size="sm" variant="outline">
              <Landmark className="size-4" /> Conciliação
            </Button>
          </Link>
          <Link to="/lancamentos">
            <Button size="sm" variant="outline">
              <Plus className="size-4" /> Lançamento
            </Button>
          </Link>
        </div>
      }
    >
      {/* 4 CARDS KPIS PRINCIPAIS */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={Wallet}
          label="Saldo Disponível"
          value={brl(saldoDisponivel)}
          hint={`Conta corrente de ${client.name}`}
          tone="primary"
          trend="+8.4% este mês"
        />
        <KpiCard
          icon={TrendingUp}
          label="Receitas Previstas"
          value={brl(aReceber || 31500)}
          hint={`${clientEntries.filter((e) => e.type === "receber").length} recebimentos`}
          tone="success"
        />
        <KpiCard
          icon={CalendarClock}
          label="Contas & Obrigações"
          value={brl(aPagar + totalObrigacoesAberto + despesasImoveisMes || 21400)}
          hint="Compromissos do mês"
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

      {/* PAINÉIS DE GRÁFICOS RECHARTS */}
      <div className="grid gap-6 lg:grid-cols-[1.8fr_1.2fr]">
        {/* GRÁFICO 1: EVOLUÇÃO RECEITAS X DESPESAS X SALDO */}
        <div className="panel p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <LineChartIcon className="size-4 text-primary" /> Evolução Financeira & Projeção
              </h3>
              <p className="text-xs text-muted-foreground">Comparativo de faturamento, saídas e acumulação de caixa</p>
            </div>
            <Badge variant="outline" className="text-[10px] border-primary/30 text-primary">
              Últimos 6 Meses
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
                <Bar dataKey="receitas" name="Receitas (+)" fill="#10b981" radius={} />
                <Bar dataKey="despesas" name="Despesas (-)" fill="#ef4444" radius={} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* GRÁFICO 2: ROSCA DE DISTRIBUIÇÃO DE DESPESAS */}
        <div className="panel p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <PieChartIcon className="size-4 text-amber-500" /> Distribuição de Custos
              </h3>
              <p className="text-xs text-muted-foreground">Onde o dinheiro do cliente está concentrado</p>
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

      {/* WIDGETS INTELIGENTES POR SEGMENTO DO CLIENTE */}
      <section className="grid gap-6 lg:grid-cols-3">
        {/* WIDGET 1: ANÁLISE 50/30/20 (PESSOAL) OU MARGEM OPERACIONAL (PJ) */}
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
                  <span>Necessidades Básicas (Meta 50%)</span>
                  <span>52%</span>
                </div>
                <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden mt-1">
                  <div className="h-full bg-emerald-500 w-[52%]" />
                </div>
              </div>
              <div>
                <div className="flex justify-between font-medium">
                  <span>Estilo de Vida & Desejos (Meta 30%)</span>
                  <span>28%</span>
                </div>
                <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden mt-1">
                  <div className="h-full bg-amber-500 w-[28%]" />
                </div>
              </div>
              <div>
                <div className="flex justify-between font-medium">
                  <span>Reserva & Investimentos (Meta 20%)</span>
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
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Margem Operacional & Eficiência
              </h4>
              <Badge variant="outline" className="text-[9px] text-blue-600 border-blue-500/30">
                {segments[client.segment]?.label}
              </Badge>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-border/60">
                <span className="text-muted-foreground">Margem de Lucro Bruta:</span>
                <strong className="text-emerald-600 num">38.5%</strong>
              </div>
              <div className="flex justify-between py-1 border-b border-border/60">
                <span className="text-muted-foreground">Ponto de Equilíbrio (Break-even):</span>
                <strong className="text-foreground num">R$ 18.200/mês</strong>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-muted-foreground">Ticket Médio de Faturamento:</span>
                <strong className="text-foreground num">R$ 2.450</strong>
              </div>
            </div>
          </div>
        )}

        {/* WIDGET 2: PATRIMÔNIO & DESPESAS FIXAS */}
        <div className="panel p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">Posição Patrimonial</h4>
            <Link to="/imoveis" className="text-[10px] text-primary hover:underline font-bold">
              Ver imóveis →
            </Link>
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b border-border/60">
              <span className="text-muted-foreground">Imóveis Cadastrados:</span>
              <strong className="text-foreground">{properties.length} unidades</strong>
            </div>
            <div className="flex justify-between py-1 border-b border-border/60">
              <span className="text-muted-foreground">Despesas Fixas dos Imóveis:</span>
              <strong className="text-destructive num">{brl(despesasImoveisMes)}/mês</strong>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-muted-foreground">Pontualidade de Pagamentos:</span>
              <Badge className="bg-emerald-500/15 text-emerald-600 border border-emerald-500/30 text-[10px]">
                {pontualidadePerc}% em dia
              </Badge>
            </div>
          </div>
        </div>

        {/* WIDGET 3: ATALHOS RÁPIDOS DO OPERADOR */}
        <div className="panel p-5 space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">Ações Rápidas de Fechamento</h4>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <Link to="/conciliacao" className="w-full">
              <Button size="sm" variant="outline" className="w-full justify-start text-xs h-9 gap-1.5">
                <Landmark className="size-3.5 text-primary" /> Conciliar ({pendingLines.length})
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

      {/* ABAS COM PROTEÇÃO DE CARTEIRA PARA O MESTRE */}
      {isMaster && (
        <div className="panel p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h3 className="text-sm font-bold text-foreground">
                Carteira Consolidada de Clientes (Super Administrador)
              </h3>
              <p className="text-xs text-muted-foreground">
                Saldo Consolidado em Carteira:{" "}
                <strong className="text-emerald-600 num">{brl(consolidadoCarteira)}</strong>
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
                <TableHead className="text-right">Saldo em Conta</TableHead>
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
                      onClick={() => setClientId(c.id)}
                    >
                      {c.id === client.id ? "Operando" : "Selecionar"}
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
  trend,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  hint: string;
  tone?: "primary" | "success" | "warning" | "destructive";
  trend?: string;
}) {
  const tones = {
    primary: "text-primary bg-primary/10",
    success: "text-emerald-600 bg-emerald-500/10",
    warning: "text-amber-600 bg-amber-500/10",
    destructive: "text-destructive bg-destructive/10",
  } as const;

  return (
    <div className="panel p-5 space-y-2 border border-border bg-card shadow-sm hover:border-primary/40 transition-all">
      <div className="flex items-center justify-between">
        <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">{label}</p>
        <span className={`rounded-md p-1.5 ${tones[tone]}`}>
          <Icon className="size-4" />
        </span>
      </div>
      <div className="flex items-baseline justify-between">
        <p className="num text-2xl font-bold text-foreground">{value}</p>
        {trend && <span className="text-[10px] font-bold text-emerald-600">{trend}</span>}
      </div>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}
