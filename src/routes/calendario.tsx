import { useState, useMemo, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  Calendar as CalendarIcon,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  Landmark,
  Plus,
  Receipt,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useActiveClient } from "@/context/client-context";
import { brl, dateBR } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/calendario")({
  head: () => ({
    meta: [
      { title: "Calendário Financeiro — BPO Flow" },
      {
        name: "description",
        content: "Grade mensal interativa de vencimentos, obrigações e despesas de imóveis.",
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

  // Navegação de Mês e Ano (Agosto de 2026 padrão)
  const [currentYear, setCurrentYear] = useState(2026);
  const [currentMonth, setCurrentMonth] = useState(7); // 0 = Jan, 7 = Ago
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const monthNames = [
    "Janeiro",
    "Fevereiro",
    "Março",
    "Abril",
    "Maio",
    "Junho",
    "Julho",
    "Agosto",
    "Setembro",
    "Outubro",
    "Novembro",
    "Dezembro",
  ];

  const weekDays = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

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

  // Unifica todos os eventos de Lançamentos, Obrigações e Imóveis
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
        counterparty: e.counterparty,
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
        counterparty: o.responsible || client.name,
      });
    });

    propExpenses.forEach((pe) => {
      list.push({
        id: pe.id,
        title: `${pe.propertyName} — ${pe.description}`,
        type: "despesa",
        amount: pe.amount,
        due: pe.date || `2026-08-${String(pe.dueDay || 15).padStart(2, "0")}`,
        origin: "Imóvel",
        counterparty: "Imóvel",
      });
    });

    return list;
  }, [entries, obligations, propExpenses, client.name]);

  // Cálculos da Grade do Calendário
  const calendarDays = useMemo(() => {
    const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
    const totalDays = new Date(currentYear, currentMonth + 1, 0).getDate();
    const days: Array<{ day: number; dateStr: string; events: any[]; isCurrentMonth: boolean }> = [];

    // Dias do mês atual
    for (let i = 1; i <= totalDays; i++) {
      const monthStr = String(currentMonth + 1).padStart(2, "0");
      const dayStr = String(i).padStart(2, "0");
      const dateStr = `${currentYear}-${monthStr}-${dayStr}`;
      const dayEvents = allEvents.filter((e) => e.due === dateStr);
      days.push({ day: i, dateStr, events: dayEvents, isCurrentMonth: true });
    }

    return { firstDayIndex, days, totalDays };
  }, [currentYear, currentMonth, allEvents]);

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
    setSelectedDay(null);
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
    setSelectedDay(null);
  };

  // Eventos filtrados para a listagem (dia selecionado ou todos do mês)
  const currentMonthStr = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}`;
  const monthEvents = allEvents.filter((e) => e.due.startsWith(currentMonthStr));

  const displayedEvents = useMemo(() => {
    if (selectedDay !== null) {
      const targetDate = `${currentMonthStr}-${String(selectedDay).padStart(2, "0")}`;
      return monthEvents.filter((e) => e.due === targetDate);
    }
    return monthEvents.sort((a, b) => a.due.localeCompare(b.due));
  }, [selectedDay, monthEvents, currentMonthStr]);

  const totalPagarMes = monthEvents.filter((e) => e.type === "despesa").reduce((s, e) => s + e.amount, 0);
  const totalReceberMes = monthEvents.filter((e) => e.type === "receita").reduce((s, e) => s + e.amount, 0);

  return (
    <AppShell
      title="Calendário Financeiro"
      subtitle={`Vencimentos, obrigações e contas fixas de ${client.name}`}
      actions={
        <div className="flex items-center gap-2">
          <Link to="/lancamentos">
            <Button size="sm">
              <Plus className="size-4" /> Novo Lançamento
            </Button>
          </Link>
        </div>
      }
    >
      {/* KPIS DO MÊS */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="panel p-5 space-y-1">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">A Pagar no Mês</p>
          <p className="text-2xl font-bold num text-destructive">{brl(totalPagarMes)}</p>
          <p className="text-xs text-muted-foreground">
            {monthEvents.filter((e) => e.type === "despesa").length} compromissos agendados
          </p>
        </div>
        <div className="panel p-5 space-y-1">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">A Receber no Mês</p>
          <p className="text-2xl font-bold num text-emerald-600">{brl(totalReceberMes)}</p>
          <p className="text-xs text-muted-foreground">
            {monthEvents.filter((e) => e.type === "receita").length} entradas previstas
          </p>
        </div>
        <div className="panel p-5 space-y-1">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Resultado Previsto</p>
          <p
            className={`text-2xl font-bold num ${totalReceberMes - totalPagarMes >= 0 ? "text-emerald-600" : "text-destructive"}`}
          >
            {brl(totalReceberMes - totalPagarMes)}
          </p>
          <p className="text-xs text-muted-foreground">
            {monthNames[currentMonth]} / {currentYear}
          </p>
        </div>
      </section>

      {/* GRADE VISUAL DO CALENDÁRIO MENSAL + LISTA LATERAL */}
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        {/* LADO ESQUERDO: GRADE MENSAL (7 COLUNAS) */}
        <div className="panel p-5 space-y-4">
          {/* Navegador de Mês */}
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
              <CalendarIcon className="size-4 text-primary" />
              {monthNames[currentMonth]} de {currentYear}
            </h2>
            <div className="flex items-center gap-1.5">
              <Button size="sm" variant="outline" className="h-8 px-2" onClick={handlePrevMonth}>
                <ChevronLeft className="size-4" />
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-8 text-xs"
                onClick={() => {
                  setCurrentMonth(7); // Agosto
                  setCurrentYear(2026);
                  setSelectedDay(null);
                }}
              >
                Hoje
              </Button>
              <Button size="sm" variant="outline" className="h-8 px-2" onClick={handleNextMonth}>
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>

          {/* Cabeçalho dos Dias da Semana */}
          <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-bold text-muted-foreground uppercase">
            {weekDays.map((wd) => (
              <div key={wd} className="py-1">
                {wd}
              </div>
            ))}
          </div>

          {/* Células dos Dias */}
          <div className="grid grid-cols-7 gap-1.5 pt-1">
            {/* Espaçadores dos dias anteriores */}
            {Array.from({ length: calendarDays.firstDayIndex }).map((_, idx) => (
              <div
                key={`empty-${idx}`}
                className="h-20 rounded-lg bg-secondary/10 border border-transparent opacity-30"
              />
            ))}

            {/* Dias do Mês */}
            {calendarDays.days.map((item) => {
              const isSelected = selectedDay === item.day;
              const hasEvents = item.events.length > 0;
              const hasExpense = item.events.some((e) => e.type === "despesa");
              const hasIncome = item.events.some((e) => e.type === "receita");

              return (
                <button
                  key={item.day}
                  type="button"
                  onClick={() => setSelectedDay(isSelected ? null : item.day)}
                  className={`h-20 rounded-lg p-2 flex flex-col justify-between text-left transition-all border ${
                    isSelected
                      ? "border-primary bg-primary/10 ring-2 ring-primary/40 shadow-sm"
                      : hasEvents
                        ? "border-border bg-card hover:bg-secondary/40"
                        : "border-border/50 bg-secondary/15 hover:bg-secondary/30"
                  }`}
                >
                  <span className={`text-xs font-bold ${isSelected ? "text-primary" : "text-foreground"}`}>
                    {item.day}
                  </span>

                  {hasEvents && (
                    <div className="space-y-0.5 w-full">
                      {hasExpense && (
                        <div className="flex items-center justify-between text-[10px] font-bold text-destructive truncate leading-none">
                          <span className="truncate">Pag:</span>
                          <span>
                            {brl(item.events.filter((e) => e.type === "despesa").reduce((s, e) => s + e.amount, 0))}
                          </span>
                        </div>
                      )}
                      {hasIncome && (
                        <div className="flex items-center justify-between text-[10px] font-bold text-emerald-600 truncate leading-none">
                          <span className="truncate">Rec:</span>
                          <span>
                            {brl(item.events.filter((e) => e.type === "receita").reduce((s, e) => s + e.amount, 0))}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* LADO DIREITO: LISTA DETALHADA DE COMPROMISSOS */}
        <div className="panel p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h3 className="text-sm font-bold text-foreground">
                {selectedDay !== null
                  ? `Vencimentos do dia ${selectedDay} de ${monthNames[currentMonth]}`
                  : `Todos os Vencimentos de ${monthNames[currentMonth]}`}
              </h3>
              <p className="text-xs text-muted-foreground">{displayedEvents.length} compromissos encontrados</p>
            </div>
            {selectedDay !== null && (
              <Button size="sm" variant="ghost" className="text-xs h-7" onClick={() => setSelectedDay(null)}>
                Ver todos do mês
              </Button>
            )}
          </div>

          {displayedEvents.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground space-y-2">
              <CalendarDays className="mx-auto size-8 text-muted-foreground/30" />
              <p className="font-semibold text-foreground">Nenhum vencimento agendado.</p>
              <p>Clique em outro dia do calendário ou cadastre um novo lançamento.</p>
            </div>
          ) : (
            <div className="divide-y divide-border text-sm max-h-[28rem] overflow-y-auto pr-1">
              {displayedEvents.map((evt) => (
                <div key={evt.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-foreground text-xs leading-snug">{evt.title}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Vence em <strong>{dateBR(evt.due)}</strong> · {evt.counterparty}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1">
                      <Badge variant="secondary" className="text-[9px] px-1 py-0">
                        {evt.origin}
                      </Badge>
                    </div>
                  </div>
                  <span
                    className={`num font-bold text-xs shrink-0 ${
                      evt.type === "receita" ? "text-emerald-600" : "text-destructive"
                    }`}
                  >
                    {evt.type === "receita" ? `+ ${brl(evt.amount)}` : `- ${brl(evt.amount)}`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
