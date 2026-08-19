import { useState, useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  CalendarClock,
  CircleCheck,
  Landmark,
  LineChart as LineChartIcon,
  Plus,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { AppShell } from "@/components/AppShell";
import { useActiveClient } from "@/context/client-context";
import { useAuth } from "@/context/auth-context";
import { bankLines, entries, glebas } from "@/lib/mock-data";
import { brl, dateBR } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { segments } from "@/lib/segments";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Cockpit Financeiro — BPO Flow" },
      {
        name: "description",
        content: "Painel executivo financeiro isolado por cliente.",
      },
    ],
  }),
  component: PainelPrincipal,
});

const monthlyFlowData = [
  { mes: "Jan/26", entradas: 1438.04, saidas: 1419.76, saldo: 18.28 },
  { mes: "Fev/26", entradas: 3777.09, saidas: 3764.0, saldo: 31.37 },
  { mes: "Mar/26", entradas: 1924.84, saidas: 1859.22, saldo: 96.99 },
  { mes: "Abr/26", entradas: 1025.0, saidas: 1121.99, saldo: 0.0 },
  { mes: "Mai/26", entradas: 909.88, saidas: 909.88, saldo: 0.0 },
  { mes: "Jun/26", entradas: 761.87, saidas: 761.87, saldo: 0.0 },
  { mes: "Jul/26", entradas: 754.1, saidas: 754.1, saldo: 0.0 },
  { mes: "Ago/26 (Proj)", entradas: 3215.0, saidas: 1376.92, saldo: 1838.08 },
];

const expenseCategoryData = [
  { name: "Insumos & Agro", valor: 218400, color: "#10b981" },
  { name: "Arrendamentos", valor: 397200, color: "#3b82f6" },
  { name: "Combustível", valor: 74880, color: "#f59e0b" },
  { name: "Utilidades & Energia", valor: 15220, color: "#8b5cf6" },
  { name: "Impostos & Taxas", valor: 12400, color: "#ef4444" },
];

const healthStyle: Record<string, string> = {
  ok: "bg-success/15 text-success border-success/30",
  atencao: "bg-warning/15 text-warning border-warning/30",
  critico: "bg-destructive/15 text-destructive border-destructive/30",
};
const healthLabel: Record<string, string> = { ok: "Em dia", atencao: "Atenção", critico: "Crítico" };

function PainelPrincipal() {
  const { client, clients: myClients, setClientId } = useActiveClient();
  const { isMaster } = useAuth();

  // ISOLAMENTO ESTRITO: Todos os dados pertencem EXCLUSIVAMENTE ao cliente ativo
  const clientEntries = useMemo(() => entries.filter((e) => e.clientId === client.id), [client.id]);
  const pending = useMemo(() => bankLines.filter((b) => b.clientId === client.id), [client.id]);
  const areas = useMemo(() => glebas.filter((g) => g.clientId === client.id), [client.id]);

  const saldoCliente = client.balance || 0;
  const consolidadoCarteira = myClients.reduce((s, c) => s + (c.balance || 0), 0);
  const aReceber = clientEntries.filter((e) => e.type === "receber").reduce((s, e) => s + e.amount, 0);
  const aPagar = clientEntries.filter((e) => e.type === "pagar").reduce((s, e) => s + e.amount, 0);

  return (
    <AppShell
      title="Cockpit do Cliente Ativo"
      subtitle={`Gestão Financeira e Resultados Isolados · ${client.name} (${client.city})`}
      actions={
        <div className="flex items-center gap-2">
          <Link to="/conciliacao">
            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white">
              <Landmark className="size-4" /> Conciliação
            </Button>
          </Link>
          <Link to="/lancamentos">
            <Button size="sm" variant="outline">
              <Plus className="size-4" /> Novo Lançamento
            </Button>
          </Link>
        </div>
      }
    >
      {/* 4 CARDS KPIS — ESTRITAMENTE DO CLIENTE ATIVO */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          icon={Wallet}
          label="Saldo em Conta (Cliente Ativo)"
          value={brl(saldoCliente)}
          hint={`Disponível em ${client.name}`}
          tone="primary"
        />
        <Kpi
          icon={TrendingUp}
          label="A Receber (Próximos 30 dias)"
          value={brl(aReceber)}
          hint={`${clientEntries.filter((e) => e.type === "receber").length} títulos previstos`}
          tone="success"
        />
        <Kpi
          icon={CalendarClock}
          label="A Pagar (Cliente Ativo)"
          value={brl(aPagar)}
          hint={`${client.dueToday || 0} contas vencendo hoje`}
          tone="warning"
        />
        <Kpi
          icon={AlertTriangle}
          label="Pendências de Conciliação"
          value={`${pending.length} itens`}
          hint={`${client.overdue || 0} títulos em atraso`}
          tone="destructive"
        />
      </section>

      {/* ABAS COM PROTEÇÃO DE ACESSO PARA CARTEIRA CONSOLIDADA */}
      <Tabs defaultValue="graficos" className="space-y-4">
        <TabsList className="bg-secondary/60 p-1">
          <TabsTrigger value="graficos" className="text-xs font-semibold px-4">
            <LineChartIcon className="size-3.5 mr-1.5" /> Visão Financeira do Cliente
          </TabsTrigger>
          <TabsTrigger value="operacional" className="text-xs font-semibold px-4">
            Agenda & Safras do Cliente
          </TabsTrigger>
          {/* A ABA DE CARTEIRA CONSOLIDADA SÓ É VISÍVEL PARA SUPER ADMIN */}
          {isMaster && (
            <TabsTrigger value="carteira" className="text-xs font-semibold px-4">
              Carteira Multi-Cliente ({myClients.length})
            </TabsTrigger>
          )}
        </TabsList>

        {/* ABA 1: GRÁFICOS DO CLIENTE ATIVO */}
        <TabsContent value="graficos" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
            <div className="panel p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <h3 className="text-sm font-bold">Evolução de Caixa — {client.name}</h3>
                  <p className="text-xs text-muted-foreground">Histórico realizado e projeção do cliente ativo</p>
                </div>
                <Badge variant="outline" className="text-xs border-primary/40 text-primary">
                  Exercício 2026
                </Badge>
              </div>

              <div className="h-72 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthlyFlowData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorEntradas" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="colorSaidas" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                    <XAxis dataKey="mes" textAnchor="middle" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`} />
                    <Tooltip
                      formatter={(v: any) => [brl(Number(v)), ""]}
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        borderColor: "#334155",
                        color: "#fff",
                        borderRadius: 8,
                      }}
                    />
                    <Legend />
                    <Area
                      type="monotone"
                      dataKey="entradas"
                      name="Entradas (R$)"
                      stroke="#10b981"
                      fillOpacity={1}
                      fill="url(#colorEntradas)"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="saidas"
                      name="Saídas (R$)"
                      stroke="#ef4444"
                      fillOpacity={1}
                      fill="url(#colorSaidas)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="panel p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <h3 className="text-sm font-bold">Distribuição de Despesas</h3>
                  <p className="text-xs text-muted-foreground">Custos exclusivos de {client.name}</p>
                </div>
              </div>

              <div className="h-72 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={expenseCategoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={85}
                      paddingAngle={4}
                      dataKey="valor"
                    >
                      {expenseCategoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v: any) => [brl(Number(v)), ""]}
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        borderColor: "#334155",
                        color: "#fff",
                        borderRadius: 8,
                      }}
                    />
                    <Legend verticalAlign="bottom" height={36} iconSize={10} wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* ABA 2: OPERACIONAL DO CLIENTE */}
        <TabsContent value="operacional" className="space-y-6">
          <div className="grid gap-6 xl:grid-cols-3">
            <div className="panel xl:col-span-2 p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h3 className="text-sm font-bold">Próximos Pagamentos e Recebimentos</h3>
                <Link to="/lancamentos" className="text-xs text-primary hover:underline font-medium">
                  Ver todos →
                </Link>
              </div>

              <div className="divide-y divide-border text-sm">
                {clientEntries.slice(0, 5).map((e) => (
                  <div key={e.id} className="flex items-center justify-between py-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`size-2.5 rounded-full shrink-0 ${
                          e.status === "atrasado"
                            ? "bg-destructive"
                            : e.type === "receber"
                              ? "bg-success"
                              : "bg-warning"
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="font-medium truncate">{e.description}</p>
                        <p className="text-xs text-muted-foreground">
                          {dateBR(e.due)} · {e.counterparty} · <span className="font-semibold">{e.category}</span>
                        </p>
                      </div>
                    </div>
                    <span className={`num font-bold shrink-0 ${e.type === "receber" ? "text-success" : ""}`}>
                      {brl(e.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="panel p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h3 className="text-sm font-bold">Safras & Centros de Custo</h3>
                <Badge variant="outline" className="border-primary/40 text-primary text-[10px]">
                  {segments[client.segment]?.label}
                </Badge>
              </div>

              {areas.length > 0 ? (
                <ul className="space-y-3 pt-1">
                  {areas.map((g) => {
                    const total = areas.reduce((s, x) => s + x.hectares, 0);
                    const pct = Math.round((g.hectares / total) * 100);
                    return (
                      <li key={g.id} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium">
                            {g.crop} · {g.name}
                          </span>
                          <span className="num text-muted-foreground">
                            {g.hectares} ha ({pct}%)
                          </span>
                        </div>
                        <Progress value={pct} className="h-1.5" />
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-xs text-muted-foreground py-8 text-center">
                  Nenhuma safra cadastrada para este cliente.
                </p>
              )}
            </div>
          </div>
        </TabsContent>

        {/* ABA 3: CARTEIRA CONSOLIDADA (EXCLUSIVA PARA SUPER ADMIN) */}
        {isMaster && (
          <TabsContent value="carteira">
            <div className="panel p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <h3 className="text-sm font-bold">Visão Consolidada da Carteira (Super Admin)</h3>
                  <p className="text-xs text-muted-foreground">
                    Saldo Total de Todos os Clientes:{" "}
                    <strong className="text-emerald-500 num">{brl(consolidadoCarteira)}</strong>
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Documento</TableHead>
                      <TableHead>Nicho</TableHead>
                      <TableHead className="text-right">Saldo</TableHead>
                      <TableHead className="text-right">Pendências</TableHead>
                      <TableHead>Status</TableHead>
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
                              Operando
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
                        <TableCell className="num text-right">{c.pendingRecon || 0} itens</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={healthStyle[c.health]}>
                            {healthLabel[c.health]}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant={c.id === client.id ? "secondary" : "outline"}
                            onClick={() => setClientId(c.id)}
                          >
                            {c.id === client.id ? "Ativo" : "Selecionar"}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </TabsContent>
        )}
      </Tabs>
    </AppShell>
  );
}

function Kpi({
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
    success: "text-success bg-success/10",
    warning: "text-warning bg-warning/10",
    destructive: "text-destructive bg-destructive/10",
  } as const;

  return (
    <div className="panel p-5 space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">{label}</p>
        <span className={`rounded-md p-1.5 ${tones[tone]}`}>
          <Icon className="size-4" />
        </span>
      </div>
      <p className="num text-2xl font-bold text-foreground">{value}</p>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}
