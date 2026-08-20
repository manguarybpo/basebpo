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
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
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
        content: "Grade mensal interativa de vencimentos, obrigações e despesas de imóveis com exclusão.",
      },
    ],
  }),
  component: CalendarioPage,
});

export function CalendarioPage() {
  const { client } = useActiveClient();

  const entriesKey = `agrobpo:entries:${client.id}`;
  const obKey = `agrobpo:obligations:${client.id}`;
  const propsKey = `agrobpo:properties:${client.id}`;
  const propAgendaKey = `agrobpo:property_agenda:${client.id}`;

  const [entries, setEntries] = useState<any[]>([]);
  const [obligations, setObligations] = useState<any[]>([]);
  const [properties, setProperties] = useState<any[]>([]);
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

  const loadData = () => {
    try {
      const e = localStorage.getItem(entriesKey);
      setEntries(e ? JSON.parse(e) : []);
      const o = localStorage.getItem(obKey);
      setObligations(o ? JSON.parse(o) : []);
      const p = localStorage.getItem(propsKey);
      setProperties(p ? JSON.parse(p) : []);
      const pa = localStorage.getItem(propAgendaKey);
      setPropExpenses(pa ? JSON.parse(pa) : []);
    } catch {}
  };

  useEffect(() => {
    loadData();
  }, [client.id, entriesKey, obKey, propsKey, propAgendaKey]);

  // UNIFICAÇÃO INTELIGENTE COM DE-DUPLICAÇÃO DE CONTAS DE IMÓVEIS
  const allEvents = useMemo(() => {
    const rawList: any[] = [];

    // 1. Lançamentos
    entries.forEach((e) => {
      rawList.push({
        id: e.id,
        rawId: e.id,
        title: e.description,
        type: e.type === "receber" ? "receita" : "despesa",
        amount: e.amount,
        due: e.due,
        origin: "Lançamento",
        counterparty: e.counterparty,
      });
    });

    // 2. Obrigações Financeiras
    obligations.forEach((o) => {
      rawList.push({
        id: o.id,
        rawId: o.id,
        title: o.title,
        type: "despesa",
        amount: o.amount,
        due: o.due,
        origin: "Obrigação",
        propertyName: o.propertyName,
        counterparty: o.responsible || client.name,
      });
    });

    // 3. Despesas de Imóveis
    propExpenses.forEach((pe) => {
      rawList.push({
        id: pe.id,
        rawId: pe.id,
        propId: pe.propertyId,
        title: `${pe.propertyName} — ${pe.description}`,
        type: "despesa",
        amount: pe.amount,
        due: pe.date || `2026-08-${String(pe.dueDay || 15).padStart(2, "0")}`,
        origin: "Imóvel",
        propertyName: pe.propertyName,
        counterparty: pe.propertyName,
      });
    });

    // DE-DUPLICAÇÃO: Se houver Obrigação e Despesa de Imóvel com mesmo valor e data, unifica em 1 só
    const uniqueMap = new Map<string, any>();

    rawList.forEach((item) => {
      const dedupeKey = `${item.due}_${Math.round(item.amount * 100)}`;
      if (uniqueMap.has(dedupeKey)) {
        const existing = uniqueMap.get(dedupeKey);
        // Dá preferência ao vínculo com imóvel para ficar mais informativo
        if (item.origin === "Imóvel" || item.propertyName) {
          uniqueMap.set(dedupeKey, { ...existing, ...item, title: item.title });
        }
      } else {
        uniqueMap.set(dedupeKey, item);
      }
    });

    return Array.from(uniqueMap.values()).sort((a, b) => a.due.localeCompare(b.due));
  }, [entries, obligations, propExpenses, client.name]);

  // FUNÇÃO PARA EXCLUIR COMPROMISSO DIRETO DO CALENDÁRIO
  const handleDeleteEvent = (evt: any) => {
    if (evt.origin === "Obrigação") {
      const updated = obligations.filter((o) => o.id !== evt.rawId);
      setObligations(updated);
      try {
        localStorage.setItem(obKey, JSON.stringify(updated));
      } catch {}
    } else if (evt.origin === "Imóvel") {
      const updatedAgenda = propExpenses.filter((p) => p.id !== evt.rawId);
      setPropExpenses(updatedAgenda);
      try {
        localStorage.setItem(propAgendaKey, JSON.stringify(updatedAgenda));
      } catch {}

      // Remove também da lista de despesas do imóvel
      const updatedProps = properties.map((p) => ({
        ...p,
        expenses: (p.expenses || []).filter((e: any) => e.id !== evt.rawId),
      }));
      setProperties(updatedProps);
      try {
        localStorage.setItem(propsKey, JSON.stringify(updatedProps));
      } catch {}
    } else {
      const updated = entries.filter((e) => e.id !== evt.rawId);
      setEntries(updated);
      try {
        localStorage.setItem(entriesKey, JSON.stringify(updated));
      } catch {}
    }

    toast.success(`Compromisso "${evt.title}" excluído do calendário!`);
  };

  // Grade de Dias do Mês
  const calendarDays = useMemo(() => {
    const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
    const totalDays = new Date(currentYear, currentMonth + 1, 0).getDate();
    const days: Array<{ day: number; dateStr: string; events: any[]; isCurrentMonth: boolean }> = [];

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

  const currentMonthStr = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}`;
  const monthEvents = allEvents.filter((e) => e.due.startsWith(currentMonthStr));

  const displayedEvents = useMemo(() => {
    if (selectedDay !== null) {
      const targetDate = `${currentMonthStr}-${String(selectedDay).padStart(2, "0")}`;
      return monthEvents.filter((e) => e.due === targetDate);
    }
    return monthEvents;
  }, [selectedDay, monthEvents, currentMonthStr]);

  const totalPagarMes = monthEvents.filter((e) => e.type === "despesa").reduce((s, e) => s + e.amount, 0);
  const totalReceberMes = monthEvents.filter((e) => e.type === "receita").reduce((s, e) => s + e.amount, 0);

  return (
    <AppShell
      title="Calendário Financeiro"
      subtitle={`Vencimentos consolidados de ${client.name}`}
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
      {/* RESUMO MENSAL */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="panel p-5 space-y-1">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">A Pagar no Mês</p>
          <p className="text-2xl font-bold num text-destructive">{brl(totalPagarMes)}</p>
          <p className="text-xs text-muted-foreground">
            {monthEvents.filter((e) => e.type === "despesa").length} contas e compromissos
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
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Saldo Previsto</p>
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

      {/* GRADE MENSAL + LISTA LATERAL COM BOTÃO DE EXCLUIR */}
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="panel p-5 space-y-4">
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
                  setCurrentMonth(7);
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

          <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-bold text-muted-foreground uppercase">
            {weekDays.map((wd) => (
              <div key={wd} className="py-1">
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5 pt-1">
            {Array.from({ length: calendarDays.firstDayIndex }).map((_, idx) => (
              <div
                key={`empty-${idx}`}
                className="h-20 rounded-lg bg-secondary/10 border border-transparent opacity-30"
              />
            ))}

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

        {/* LISTA DE COMPROMISSOS COM BOTÃO DE EXCLUIR */}
        <div className="panel p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h3 className="text-sm font-bold text-foreground">
                {selectedDay !== null
                  ? `Vencimentos do dia ${selectedDay} de ${monthNames[currentMonth]}`
                  : `Todos os Vencimentos de ${monthNames[currentMonth]}`}
              </h3>
              <p className="text-xs text-muted-foreground">
                {displayedEvents.length} compromissos encontrados (sem duplicatas)
              </p>
            </div>
            {selectedDay !== null && (
              <Button size="sm" variant="ghost" className="text-xs h-7" onClick={() => setSelectedDay(null)}>
                Ver todos
              </Button>
            )}
          </div>

          {displayedEvents.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground space-y-2">
              <CalendarDays className="mx-auto size-8 text-muted-foreground/30" />
              <p className="font-semibold text-foreground">Nenhum vencimento agendado.</p>
            </div>
          ) : (
            <div className="divide-y divide-border text-sm max-h-[28rem] overflow-y-auto pr-1">
              {displayedEvents.map((evt) => (
                <div key={evt.id} className="py-3 flex items-start justify-between gap-3 group">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-foreground text-xs leading-snug">{evt.title}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Vence em <strong>{dateBR(evt.due)}</strong> · {evt.counterparty}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1">
                      <Badge variant="secondary" className="text-[9px] px-1.5 py-0">
                        {evt.origin}
                      </Badge>
                      {evt.propertyName && (
                        <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-primary/30 text-primary">
                          <Building2 className="size-2.5 mr-1" /> {evt.propertyName}
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`num font-bold text-xs shrink-0 ${
                        evt.type === "receita" ? "text-emerald-600" : "text-destructive"
                      }`}
                    >
                      {evt.type === "receita" ? `+ ${brl(evt.amount)}` : `- ${brl(evt.amount)}`}
                    </span>

                    {/* BOTÃO EXCLUIR DIRETO NO CALENDÁRIO */}
                    <Button
                      size="sm"
                      variant="ghost"
                      className="size-7 p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => handleDeleteEvent(evt)}
                      title="Excluir este compromisso"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
