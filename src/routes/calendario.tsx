import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Dot, List } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ClientScopeNote } from "@/components/ClientScopeNote";
import { useActiveClient } from "@/context/client-context";
import { useOperacoes } from "@/context/operacoes-context";
import { boletos, contracts, nfes } from "@/lib/operacoes";
import { brl, dateBR } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/calendario")({
  head: () => ({
    meta: [
      { title: "Agenda financeira — BPO Flow" },
      { name: "description", content: "Calendário mensal, semanal e diário com obrigações, boletos, contratos, notas fiscais e tarefas do BPO por cliente." },
      { property: "og:title", content: "Agenda financeira — BPO Flow" },
      { property: "og:description", content: "Veja pagamentos, contratos e operações por mês, semana ou dia." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CalendarioPage,
});

type EventKind = "obrigacao" | "boleto" | "contrato" | "nota" | "tarefa";

type CalEvent = {
  id: string;
  date: string;
  kind: EventKind;
  title: string;
  detail: string;
  amount?: number;
  clientId: string;
  late?: boolean;
};

const kindStyle: Record<EventKind, string> = {
  obrigacao: "border-primary/30 bg-primary/10 text-primary",
  boleto: "border-warning/30 bg-warning/10 text-warning",
  contrato: "border-info/30 bg-info/10 text-info",
  nota: "border-accent/30 bg-accent/10 text-accent",
  tarefa: "border-success/30 bg-success/10 text-success",
};

const kindLabel: Record<EventKind, string> = {
  obrigacao: "Obrigação",
  boleto: "Boleto",
  contrato: "Contrato",
  nota: "Nota fiscal",
  tarefa: "Tarefa",
};

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y!, (m ?? 1) - 1, d ?? 1);
};
const addDays = (d: Date, n: number) => {
  const c = new Date(d);
  c.setDate(c.getDate() + n);
  return c;
};
const startOfWeek = (d: Date) => addDays(d, -d.getDay());
const monthLabel = (d: Date) =>
  d.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
const weekdays = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function CalendarioPage() {
  const { scopedClientIds, clients, scope } = useActiveClient();
  const { obligations, tasks } = useOperacoes();
  const [view, setView] = useState<"lista" | "mes" | "semana" | "dia">("mes");
  const [cursor, setCursor] = useState(() => new Date());
  const [filters, setFilters] = useState<EventKind[]>([
    "obrigacao",
    "boleto",
    "contrato",
    "nota",
    "tarefa",
  ]);

  const events = useMemo<CalEvent[]>(() => {
    const list: CalEvent[] = [];
    for (const o of obligations) {
      list.push({
        id: `o-${o.id}`, date: o.due, kind: "obrigacao", title: o.title,
        detail: `${o.category} · ${o.status}`, amount: o.amount, clientId: o.clientId,
        late: o.status === "atrasado",
      });
    }
    for (const b of boletos) {
      list.push({
        id: `b-${b.id}`, date: b.due, kind: "boleto", title: b.payee,
        detail: `${b.bank} · ${b.status.replace("_", " ")}`, amount: b.amount,
        clientId: b.clientId, late: b.status === "vencido",
      });
    }
    for (const c of contracts) {
      list.push({
        id: `c-${c.id}`, date: c.end, kind: "contrato", title: `Vence ${c.title}`,
        detail: `${c.number} · ${c.counterparty}`, amount: c.amount, clientId: c.clientId,
        late: c.status === "vencendo",
      });
    }
    for (const n of nfes) {
      list.push({
        id: `n-${n.id}`, date: n.issued, kind: "nota", title: `${n.model} ${n.number}`,
        detail: `${n.kind} · ${n.partner}`, amount: n.amount, clientId: n.clientId,
      });
    }
    for (const t of tasks) {
      list.push({
        id: `t-${t.id}`, date: t.due, kind: "tarefa", title: t.title,
        detail: `${t.owner} · ${t.tag}`, clientId: t.clientId,
      });
    }
    return list.filter(
      (e) => scopedClientIds.includes(e.clientId) && filters.includes(e.kind),
    );
  }, [obligations, tasks, scopedClientIds, filters]);

  const byDay = useMemo(() => {
    const map = new Map<string, CalEvent[]>();
    for (const e of events) {
      const arr = map.get(e.date) ?? [];
      arr.push(e);
      map.set(e.date, arr);
    }
    return map;
  }, [events]);

  const step = (dir: number) => {
    const c = new Date(cursor);
    if (view === "mes" || view === "lista") c.setMonth(c.getMonth() + dir);
    else if (view === "semana") c.setDate(c.getDate() + 7 * dir);
    else c.setDate(c.getDate() + dir);
    setCursor(c);
  };

  const clientName = (id: string) => clients.find((c) => c.id === id)?.name ?? "";

  const days = useMemo(() => {
    if (view === "dia") return [new Date(cursor)];
    if (view === "lista") {
      const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
      const total = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
      return Array.from({ length: total }, (_, i) => addDays(first, i));
    }
    if (view === "semana") {
      const s = startOfWeek(cursor);
      return Array.from({ length: 7 }, (_, i) => addDays(s, i));
    }
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const s = startOfWeek(first);
    return Array.from({ length: 42 }, (_, i) => addDays(s, i));
  }, [view, cursor]);

  const periodTotal = useMemo(() => {
    const set = new Set(days.map(iso));
    return events
      .filter((e) => set.has(e.date) && (e.kind === "obrigacao" || e.kind === "boleto"))
      .reduce((s, e) => s + (e.amount ?? 0), 0);
  }, [days, events]);

  const listRows = useMemo(() => {
    const set = new Set(days.map(iso));
    return events.filter((e) => set.has(e.date)).sort((a, b) => a.date.localeCompare(b.date));
  }, [days, events]);

  const rangeLabel =
    view === "mes" || view === "lista"
      ? monthLabel(cursor)
      : view === "semana"
        ? `${dateBR(iso(days[0]!))} — ${dateBR(iso(days[days.length - 1]!))}`
        : cursor.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });

  const today = iso(new Date());

  const EventChip = ({ e, full }: { e: CalEvent; full?: boolean }) => (
    <div
      className={`rounded-md border px-2 py-1 text-[11px] leading-tight ${kindStyle[e.kind]} ${e.late ? "ring-1 ring-destructive/40" : ""}`}
    >
      <p className="truncate font-medium">{e.title}</p>
      {full ? (
        <p className="mt-0.5 text-[10px] opacity-80">
          {kindLabel[e.kind]} · {e.detail}
          {e.amount ? ` · ${brl(e.amount)}` : ""}
          {scope === "todos" ? ` · ${clientName(e.clientId)}` : ""}
        </p>
      ) : null}
    </div>
  );

  return (
    <AppShell
      title="Agenda financeira"
      subtitle="Operações, pagamentos, contratos e notas por mês, semana ou dia"
      actions={
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" aria-label="Anterior" onClick={() => step(-1)}>
            <ChevronLeft className="size-4" />
          </Button>
          <Button variant="outline" onClick={() => setCursor(new Date())}>
            Hoje
          </Button>
          <Button variant="outline" size="icon" aria-label="Próximo" onClick={() => step(1)}>
            <ChevronRight className="size-4" />
          </Button>
        </div>
      }
    >
      <ClientScopeNote />

      <div className="panel flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold capitalize">
            <CalendarDays className="size-4 text-primary" /> {rangeLabel}
          </p>
          <p className="num mt-1 text-xs text-muted-foreground">
            A pagar no período: {brl(periodTotal)}
          </p>
        </div>
        <Tabs value={view} onValueChange={(v) => setView(v as typeof view)}>
          <TabsList>
            <TabsTrigger value="lista">Lista</TabsTrigger>
            <TabsTrigger value="mes">Mensal</TabsTrigger>
            <TabsTrigger value="semana">Semanal</TabsTrigger>
            <TabsTrigger value="dia">Diário</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="flex flex-wrap gap-2">
        {(Object.keys(kindLabel) as EventKind[]).map((k) => {
          const on = filters.includes(k);
          return (
            <button
              key={k}
              type="button"
              onClick={() =>
                setFilters((prev) => (on ? prev.filter((p) => p !== k) : [...prev, k]))
              }
              className={`rounded-full border px-3 py-1 text-xs transition ${on ? kindStyle[k] : "border-border text-muted-foreground"}`}
            >
              <Dot className="mr-0.5 inline size-3" />
              {kindLabel[k]}
            </button>
          );
        })}
      </div>

      {view === "lista" ? (
        <div className="panel divide-y divide-border p-0">
          <header className="flex items-center gap-2 px-4 py-3 text-sm font-semibold">
            <List className="size-4 text-primary" /> Lista de compromissos do mês
          </header>
          {listRows.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-muted-foreground">
              Nenhum compromisso neste mês com os filtros atuais.
            </p>
          ) : (
            listRows.map((e) => (
              <div key={e.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="num w-16 shrink-0 text-xs text-muted-foreground">{dateBR(e.date)}</span>
                  <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] ${kindStyle[e.kind]}`}>
                    {kindLabel[e.kind]}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{e.title}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {e.detail}
                      {scope === "todos" ? ` · ${clientName(e.clientId)}` : ""}
                    </p>
                  </div>
                </div>
                <span className={`num text-sm font-semibold ${e.late ? "text-destructive" : ""}`}>
                  {e.amount ? brl(e.amount) : "—"}
                </span>
              </div>
            ))
          )}
        </div>
      ) : view === "mes" ? (
        <div className="panel overflow-hidden p-2">
          <div className="grid grid-cols-7 gap-1 pb-1 text-center text-[11px] font-medium text-muted-foreground">
            {weekdays.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {days.map((d) => {
              const key = iso(d);
              const items = byDay.get(key) ?? [];
              const outside = d.getMonth() !== cursor.getMonth();
              return (
                <button
                  type="button"
                  key={key}
                  onClick={() => {
                    setCursor(d);
                    setView("dia");
                  }}
                  className={`min-h-[6.5rem] rounded-md border p-1.5 text-left align-top transition hover:border-primary/40 ${outside ? "border-transparent bg-secondary/20 opacity-50" : "border-border bg-card"} ${key === today ? "ring-1 ring-primary" : ""}`}
                >
                  <span className="num text-xs font-semibold">{d.getDate()}</span>
                  <div className="mt-1 space-y-1">
                    {items.slice(0, 3).map((e) => (
                      <EventChip key={e.id} e={e} />
                    ))}
                    {items.length > 3 ? (
                      <p className="text-[10px] text-muted-foreground">+{items.length - 3} itens</p>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className={view === "semana" ? "grid gap-3 md:grid-cols-7" : "grid gap-3"}>
          {days.map((d) => {
            const key = iso(d);
            const items = (byDay.get(key) ?? []).sort((a, b) => a.kind.localeCompare(b.kind));
            return (
              <div key={key} className="panel p-3">
                <header className="mb-2 flex items-center justify-between">
                  <p className="text-sm font-semibold capitalize">
                    {d.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" })}
                  </p>
                  <Badge variant="outline" className="num text-[10px] text-muted-foreground">
                    {items.length}
                  </Badge>
                </header>
                <div className="space-y-2">
                  {items.map((e) => (
                    <EventChip key={e.id} e={e} full />
                  ))}
                  {items.length === 0 ? (
                    <p className="rounded-md border border-dashed border-border p-3 text-center text-xs text-muted-foreground">
                      Sem compromissos
                    </p>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
