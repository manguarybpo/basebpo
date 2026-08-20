import { useState, useMemo, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  CalendarClock,
  CircleCheck,
  Landmark,
  LineChart as LineChartIcon,
  Plus,
  Receipt,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useActiveClient } from "@/context/client-context";
import { useAuth } from "@/context/auth-context";
import { brl, dateBR } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

export function PainelPrincipal() {
  const { client, clients: myClients, setClientId } = useActiveClient();
  const { isMaster } = useAuth();

  const entriesKey = `agrobpo:entries:${client.id}`;
  const linesKey = `agrobpo:banklines:${client.id}`;

  const [clientEntries, setClientEntries] = useState<any[]>([]);
  const [pendingLines, setPendingLines] = useState<any[]>([]);

  useEffect(() => {
    try {
      const e = localStorage.getItem(entriesKey);
      setClientEntries(e ? JSON.parse(e) : []);
      const b = localStorage.getItem(linesKey);
      setPendingLines(b ? JSON.parse(b) : []);
    } catch {
      setClientEntries([]);
      setPendingLines([]);
    }
  }, [client.id, entriesKey, linesKey]);

  const aReceber = clientEntries.filter((e) => e.type === "receber").reduce((s, e) => s + (e.amount || 0), 0);
  const aPagar = clientEntries.filter((e) => e.type === "pagar").reduce((s, e) => s + (e.amount || 0), 0);
  const saldoCliente = client.balance || 0;
  const consolidadoCarteira = myClients.reduce((s, c) => s + (c.balance || 0), 0);

  return (
    <AppShell
      title="Cockpit do Cliente"
      subtitle={`Gestão Financeira & Análise de Resultados · ${client.name} (${client.city})`}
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
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          icon={Wallet}
          label="Saldo Disponível"
          value={brl(saldoCliente)}
          hint={`Conta corrente de ${client.name}`}
          tone="primary"
        />
        <Kpi
          icon={TrendingUp}
          label="A Receber"
          value={brl(aReceber)}
          hint={`${clientEntries.filter((e) => e.type === "receber").length} títulos previstos`}
          tone="success"
        />
        <Kpi
          icon={CalendarClock}
          label="A Pagar"
          value={brl(aPagar)}
          hint={`${clientEntries.filter((e) => e.type === "pagar").length} contas registradas`}
          tone="warning"
        />
        <Kpi
          icon={AlertTriangle}
          label="Pendências de Conciliação"
          value={`${pendingLines.length} itens`}
          hint={pendingLines.length === 0 ? "Extrato em dia" : "Aguardando conciliação"}
          tone={pendingLines.length > 0 ? "destructive" : "primary"}
        />
      </section>

      <Tabs defaultValue="visao" className="space-y-4">
        <TabsList className="bg-secondary/60 p-1">
          <TabsTrigger value="visao" className="text-xs font-semibold px-4">
            <LineChartIcon className="size-3.5 mr-1.5" /> Visão Operacional do Cliente
          </TabsTrigger>
          {isMaster && (
            <TabsTrigger value="carteira" className="text-xs font-semibold px-4">
              Carteira Consolidada ({myClients.length})
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="visao" className="space-y-6">
          <div className="panel p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-bold">Lançamentos Recentes de {client.name}</h3>
                <p className="text-xs text-muted-foreground">Títulos registrados nesta conta</p>
              </div>
              <Link to="/lancamentos" className="text-xs text-primary hover:underline font-medium">
                Ver todos →
              </Link>
            </div>

            {clientEntries.length === 0 ? (
              <div className="py-12 text-center text-sm text-muted-foreground space-y-2">
                <Receipt className="mx-auto size-8 text-muted-foreground/40" />
                <p className="font-semibold text-foreground">Nenhuma movimentação registrada.</p>
                <p className="text-xs">
                  Este cliente está zerado. Os lançamentos aparecerão aqui conforme forem adicionados.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border text-sm">
                {clientEntries.slice(0, 6).map((e) => (
                  <div key={e.id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="font-medium">{e.description}</p>
                      <p className="text-xs text-muted-foreground">
                        {dateBR(e.due)} · {e.counterparty}
                      </p>
                    </div>
                    <span className={`num font-bold ${e.type === "receber" ? "text-success" : ""}`}>
                      {brl(e.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {isMaster && (
          <TabsContent value="carteira">
            <div className="panel p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h3 className="text-sm font-bold">Carteira de Clientes (Super Admin)</h3>
                <p className="text-xs text-muted-foreground">
                  Saldo Total: <strong className="text-emerald-500 num">{brl(consolidadoCarteira)}</strong>
                </p>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Documento</TableHead>
                    <TableHead>Nicho</TableHead>
                    <TableHead className="text-right">Saldo</TableHead>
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
