import { useState, useMemo, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Landmark,
  Plus,
  Receipt,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useActiveClient } from "@/context/client-context";
import { brl, dateBR } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/calendario")({
  head: () => ({
    meta: [
      { title: "Agenda Financeira — BPO Flow" },
      {
        name: "description",
        content: "Calendário financeiro com vencimentos de obrigações e despesas de imóveis.",
      },
    ],
  }),
  component: CalendarioPage,
});

export function CalendarioPage() {
  const { client } = useActiveClient();

  const entriesKey = `agrobpo:entries:${client.id}`;
  const obKey = `agrobpo:obligations:${client.id}`;
  const propAgendaKey = `agrobpo:property_agenda:${client.id}`;

  const [entries, setEntries] = useState<any[]>([]);
  const [obligations, setObligations] = useState<any[]>([]);
  const [propExpenses, setPropExpenses] = useState<any[]>([]);

  useEffect(() => {
    try {
      const e = localStorage.getItem(entriesKey);
      setEntries(e ? JSON.parse(e) : []);
      const o = localStorage.getItem(obKey);
      setObligations(o ? JSON.parse(o) : []);
      const p = localStorage.getItem(propAgendaKey);
      setPropExpenses(p ? JSON.parse(p) : []);
    } catch {}
  }, [client.id, entriesKey, obKey, propAgendaKey]);

  // Unifica todos os eventos na agenda
  const allEvents = useMemo(() => {
    const list: any[] = [];

    entries.forEach((e) => {
      list.push({
        id: e.id,
        title: e.description,
        type: e.type === "receber" ? "receita" : "despesa",
        amount: e.amount,
        due: e.due,
        origin: "Lançamento",
      });
    });

    obligations.forEach((o) => {
      list.push({
        id: o.id,
        title: o.title,
        type: "despesa",
        amount: o.amount,
        due: o.due,
        origin: "Obrigação",
      });
    });

    // Despesas de Imóveis sincronizadas
    propExpenses.forEach((pe) => {
      list.push({
        id: pe.id,
        title: `${pe.propertyName} — ${pe.description}`,
        type: "despesa",
        amount: pe.amount,
        due: pe.date || "2026-08-15",
        origin: "Imóvel",
      });
    });

    return list.sort((a, b) => a.due.localeCompare(b.due));
  }, [entries, obligations, propExpenses]);

  const totalDespesas = allEvents.filter((e) => e.type === "despesa").reduce((s, e) => s + e.amount, 0);

  return (
    <AppShell
      title="Agenda Financeira"
      subtitle={`Vencimentos, contas a pagar e despesas de imóveis de ${client.name}`}
      actions={
        <Badge variant="outline" className="text-xs border-primary/40 text-primary py-1 px-3">
          Total no Mês: {brl(totalDespesas)}
        </Badge>
      }
    >
      <div className="panel p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div>
            <h3 className="text-sm font-bold">Compromissos Agendados para Agosto/2026</h3>
            <p className="text-xs text-muted-foreground">
              Inclui contas a pagar, tributos e despesas fixas dos imóveis
            </p>
          </div>
        </div>

        {allEvents.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground space-y-2">
            <CalendarDays className="mx-auto size-8 text-muted-foreground/40" />
            <p className="font-semibold text-foreground">Nenhum compromisso agendado para este mês.</p>
          </div>
        ) : (
          <div className="divide-y divide-border text-sm">
            {allEvents.map((evt) => (
              <div key={evt.id} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <span className="num font-mono text-xs text-muted-foreground w-20">{dateBR(evt.due)}</span>
                  <div>
                    <p className="font-medium text-foreground">{evt.title}</p>
                    <Badge variant="secondary" className="text-[10px] mt-0.5">
                      {evt.origin}
                    </Badge>
                  </div>
                </div>
                <span className={`num font-bold ${evt.type === "receita" ? "text-success" : "text-destructive"}`}>
                  {evt.type === "receita" ? `+ ${brl(evt.amount)}` : `- ${brl(evt.amount)}`}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
