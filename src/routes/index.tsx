import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, CalendarClock, CircleCheck, Landmark, TrendingUp, Users, Wallet } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useActiveClient } from "@/context/client-context";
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
      { title: "Painel Principal — BPO Flow" },
      {
        name: "description",
        content: "Painel executivo e visão consolidada da carteira de clientes de BPO financeiro.",
      },
    ],
  }),
  component: PainelPrincipal,
});

const healthStyle: Record<string, string> = {
  ok: "bg-success/15 text-success border-success/30",
  atencao: "bg-warning/15 text-warning border-warning/30",
  critico: "bg-destructive/15 text-destructive border-destructive/30",
};
const healthLabel: Record<string, string> = { ok: "Em dia", atencao: "Atenção", critico: "Crítico" };

function PainelPrincipal() {
  const { client, clients: myClients, setClientId } = useActiveClient();
  const clientEntries = entries.filter((e) => e.clientId === client.id);
  const pending = bankLines.filter((b) => b.clientId === client.id);
  const areas = glebas.filter((g) => g.clientId === client.id);
  const consolidado = myClients.reduce((s, c) => s + c.balance, 0);
  const aReceber = clientEntries.filter((e) => e.type === "receber").reduce((s, e) => s + e.amount, 0);
  const aPagar = clientEntries.filter((e) => e.type === "pagar").reduce((s, e) => s + e.amount, 0);

  return (
    <AppShell
      title="Painel Executivo"
      subtitle={`Gestão Financeira & BPO · Cliente Ativo: ${client.name} (${client.city})`}
      actions={
        <div className="flex items-center gap-2">
          <Link to="/conciliacao">
            <Button size="sm">
              <Landmark className="size-4" /> Conciliar Extratos
            </Button>
          </Link>
          <Link to="/lancamentos">
            <Button size="sm" variant="outline">
              + Novo Lançamento
            </Button>
          </Link>
        </div>
      }
    >
      {/* 4 CARDS KPIS NO TOPO */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          icon={Wallet}
          label="Saldo Consolidado (Carteira)"
          value={brl(consolidado)}
          hint={`${myClients.length} clientes ativos`}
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
          hint={`${client.dueToday} contas vencendo hoje`}
          tone="warning"
        />
        <Kpi
          icon={AlertTriangle}
          label="Pendências de Conciliação"
          value={String(pending.length)}
          hint={`${client.overdue} em atraso no extrato`}
          tone="destructive"
        />
      </section>

      {/* ABAS DO PAINEL */}
      <Tabs defaultValue="visao" className="space-y-4">
        <TabsList className="bg-secondary/60 p-1">
          <TabsTrigger value="visao" className="text-xs font-semibold px-4">
            Visão do Cliente Ativo
          </TabsTrigger>
          <TabsTrigger value="carteira" className="text-xs font-semibold px-4">
            Carteira de Clientes ({myClients.length})
          </TabsTrigger>
        </TabsList>

        {/* ABA 1: VISÃO DO CLIENTE ATIVO */}
        <TabsContent value="visao" className="space-y-6">
          <div className="grid gap-6 xl:grid-cols-3">
            {/* Lançamentos e Vencimentos */}
            <div className="panel xl:col-span-2 space-y-4 p-5">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <h3 className="text-sm font-bold">Agenda de Pagamentos & Recebimentos</h3>
                  <p className="text-xs text-muted-foreground">Próximos títulos do cliente {client.name}</p>
                </div>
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

            {/* Ocupação de Safras / Centros de Custo */}
            <div className="panel p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h3 className="text-sm font-bold">Ocupação & Centros de Custo</h3>
                <Badge variant="outline" className="border-primary/40 text-primary text-[10px]">
                  {segments[client.segment].label}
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
                <p className="text-xs text-muted-foreground py-6 text-center">
                  Nenhuma área ou centro de custo cadastrado.
                </p>
              )}
            </div>
          </div>
        </TabsContent>

        {/* ABA 2: CARTEIRA DE CLIENTES MULTI-BPO */}
        <TabsContent value="carteira">
          <div className="panel p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-bold">Clientes da Carteira</h3>
                <p className="text-xs text-muted-foreground">Clique em "Selecionar" para alternar o cliente ativo</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Cliente / Produtor</TableHead>
                    <TableHead>Documento</TableHead>
                    <TableHead>Nicho</TableHead>
                    <TableHead className="text-right">Saldo Consolidado</TableHead>
                    <TableHead className="text-right">Pendências</TableHead>
                    <TableHead>Saúde Financeira</TableHead>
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
                          {segments[c.segment].label}
                        </Badge>
                      </TableCell>
                      <TableCell className="num text-right font-bold">{brl(c.balance)}</TableCell>
                      <TableCell className="num text-right">{c.pendingRecon} itens</TableCell>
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
  icon: typeof Wallet;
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
