import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  CalendarClock,
  CircleCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useActiveClient } from "@/context/client-context";
import { bankLines, clients, entries, glebas } from "@/lib/mock-data";
import { brl, dateBR } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Cockpit BPO — AgroBPO Flow" },
      {
        name: "description",
        content:
          "Cockpit multi-cliente para operadores de BPO financeiro: pendências de conciliação, contas a vencer e saldos consolidados do agronegócio.",
      },
      { property: "og:title", content: "Cockpit BPO — AgroBPO Flow" },
      {
        property: "og:description",
        content: "Acompanhe a saúde financeira de todos os seus clientes em um só painel.",
      },
    ],
  }),
  component: Cockpit,
});

const healthStyle: Record<string, string> = {
  ok: "bg-success/15 text-success border-success/30",
  atencao: "bg-warning/15 text-warning border-warning/30",
  critico: "bg-destructive/15 text-destructive border-destructive/30",
};
const healthLabel: Record<string, string> = { ok: "Em dia", atencao: "Atenção", critico: "Crítico" };

function Cockpit() {
  const { client, setClientId } = useActiveClient();
  const clientEntries = entries.filter((e) => e.clientId === client.id);
  const pending = bankLines.filter((b) => b.clientId === client.id);
  const areas = glebas.filter((g) => g.clientId === client.id);
  const consolidado = clients.reduce((s, c) => s + c.balance, 0);
  const aReceber = clientEntries.filter((e) => e.type === "receber").reduce((s, e) => s + e.amount, 0);
  const aPagar = clientEntries.filter((e) => e.type === "pagar").reduce((s, e) => s + e.amount, 0);

  return (
    <AppShell
      title="Cockpit operacional"
      subtitle={`Visão consolidada da carteira e do cliente ativo · ${client.name}`}
    >
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          icon={Wallet}
          label="Saldo consolidado (carteira)"
          value={brl(consolidado)}
          hint={`${clients.length} clientes ativos`}
        />
        <Kpi
          icon={TrendingUp}
          label="A receber — cliente ativo"
          value={brl(aReceber)}
          hint="Próximos 30 dias"
          tone="success"
        />
        <Kpi
          icon={CalendarClock}
          label="A pagar — cliente ativo"
          value={brl(aPagar)}
          hint={`${client.dueToday} vencem hoje`}
          tone="warning"
        />
        <Kpi
          icon={AlertTriangle}
          label="Pendências de conciliação"
          value={String(pending.length)}
          hint={`${client.overdue} títulos em atraso`}
          tone="destructive"
        />
      </section>

      <section className="mt-6 grid gap-4 xl:grid-cols-3">
        <div className="panel xl:col-span-2">
          <header className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="text-sm font-semibold">Carteira de clientes</h2>
            <span className="text-xs text-muted-foreground">clique para trocar o cliente ativo</span>
          </header>
          <ul className="divide-y divide-border">
            {clients.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => setClientId(c.id)}
                  className={`flex w-full flex-wrap items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-secondary/50 ${c.id === client.id ? "bg-secondary/40" : ""}`}
                >
                  <div className="min-w-[12rem] flex-1">
                    <p className="text-sm font-medium">{c.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {c.doc} · {c.city}
                    </p>
                  </div>
                  <div className="num w-28 text-right text-sm">{brl(c.balance)}</div>
                  <div className="w-20 text-center text-xs text-muted-foreground">
                    {c.pendingRecon} concil.
                  </div>
                  <Badge variant="outline" className={healthStyle[c.health]}>
                    {healthLabel[c.health]}
                  </Badge>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="panel">
          <header className="border-b border-border px-5 py-4">
            <h2 className="text-sm font-semibold">Agenda de hoje e próximos dias</h2>
          </header>
          <ul className="divide-y divide-border">
            {clientEntries.slice(0, 6).map((e) => (
              <li key={e.id} className="flex items-center gap-3 px-5 py-3">
                <span
                  className={`size-2 rounded-full ${e.status === "atrasado" ? "bg-destructive" : e.type === "receber" ? "bg-success" : "bg-warning"}`}
                />
                <div className="flex-1">
                  <p className="text-sm">{e.description}</p>
                  <p className="text-xs text-muted-foreground">
                    {dateBR(e.due)} · {e.counterparty}
                  </p>
                </div>
                <span
                  className={`num text-sm ${e.type === "receber" ? "text-success" : "text-foreground"}`}
                >
                  {brl(e.amount)}
                </span>
              </li>
            ))}
          </ul>
          <div className="px-5 py-4">
            <Link
              to="/lancamentos"
              className="text-xs font-medium text-primary hover:underline"
            >
              Ver todos os lançamentos →
            </Link>
          </div>
        </div>
      </section>

      <section className="mt-6 grid gap-4 xl:grid-cols-3">
        <div className="panel xl:col-span-2">
          <header className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="text-sm font-semibold">Conciliação — fila do operador</h2>
            <Link to="/conciliacao" className="text-xs font-medium text-primary hover:underline">
              Abrir painel
            </Link>
          </header>
          <ul className="divide-y divide-border">
            {pending.slice(0, 5).map((b) => (
              <li key={b.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                <span className="w-14 text-xs text-muted-foreground">{dateBR(b.date).slice(0, 5)}</span>
                <span className="flex-1 truncate">{b.description}</span>
                {b.suggestion ? (
                  <Badge variant="outline" className="border-primary/40 text-primary">
                    sugestão {b.suggestion.confidence}%
                  </Badge>
                ) : b.kind === "rule" ? (
                  <Badge variant="outline" className="border-info/40 text-info">
                    regra
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-muted-foreground">
                    manual
                  </Badge>
                )}
                <span className={`num w-28 text-right ${b.amount > 0 ? "text-success" : ""}`}>
                  {brl(b.amount)}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="panel p-5">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold">
            <CircleCheck className="size-4 text-primary" /> Ocupação por cultura
          </h2>
          {areas.length ? (
            <ul className="space-y-4">
              {areas.map((g) => {
                const total = areas.reduce((s, x) => s + x.hectares, 0);
                const pct = Math.round((g.hectares / total) * 100);
                return (
                  <li key={g.id}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span>
                        {g.crop} · {g.name}
                      </span>
                      <span className="num text-muted-foreground">{g.hectares} ha · {pct}%</span>
                    </div>
                    <Progress value={pct} className="h-1.5" />
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Cliente sem áreas cadastradas.</p>
          )}
        </div>
      </section>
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
    <div className="panel p-5">
      <div className="flex items-start justify-between">
        <p className="text-xs tracking-wide text-muted-foreground uppercase">{label}</p>
        <span className={`rounded-md p-1.5 ${tones[tone]}`}>
          <Icon className="size-4" />
        </span>
      </div>
      <p className="num mt-3 text-2xl font-bold">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}
