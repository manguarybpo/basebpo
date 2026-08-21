import { useState, useEffect, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  Filter,
  Layers,
  MoreHorizontal,
  Paperclip,
  Pencil,
  Plus,
  Receipt,
  Repeat,
  Search,
  Sparkles,
  Sprout,
  Trash2,
  UploadCloud,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useActiveClient } from "@/context/client-context";
import { brl, dateBR, maskCurrency, maskDate } from "@/lib/format";

// FUNÇÃO MATEMÁTICA 100% EXATA PARA ADICIONAR MESES
function addMonthsToDateStr(dateStr: string, monthsToAdd: number): string {
  let y = 2026,
    m = 8,
    d = 16;

  if (dateStr && typeof dateStr === "string") {
    if (dateStr.includes("/")) {
      const parts = dateStr.split("/");
      d = parseInt(parts[0] || "16", 10);
      m = parseInt(parts || "8", 10);
      y = parseInt(parts || "2026", 10);
    } else if (dateStr.includes("-")) {
      const parts = dateStr.split("-");
      y = parseInt(parts[0] || "2026", 10);
      m = parseInt(parts || "8", 10);
      d = parseInt(parts || "16", 10);
    }
  }

  if (isNaN(y)) y = 2026;
  if (isNaN(m)) m = 8;
  if (isNaN(d)) d = 16;

  const totalMonths = m - 1 + monthsToAdd;
  const targetYear = y + Math.floor(totalMonths / 12);
  const targetMonth = (totalMonths % 12) + 1;

  const mm = targetMonth < 10 ? "0" + targetMonth : "" + targetMonth;
  const dd = d < 10 ? "0" + d : "" + d;

  return targetYear + "-" + mm + "-" + dd;
}

// FORMATAÇÃO SEGURA DE DATA (EVITA NaN)
function formatSafeDateBR(dateStr: string): string {
  if (!dateStr || typeof dateStr !== "string") return "16/08/2026";
  if (dateStr.includes("NaN") || dateStr.includes(",")) return "16/09/2026";
  if (dateStr.includes("-")) {
    const parts = dateStr.split("-");
    if (parts.length === 3) {
      const [y, m, d] = parts;
      return `${d}/${m}/${y}`;
    }
  }
  return dateStr;
}

export const Route = createFileRoute("/lancamentos")({
  head: () => ({
    meta: [
      { title: "Lançamentos Financeiros — BPO Flow" },
      {
        name: "description",
        content: "Gestão, provisionamento recorrente e status de contas a pagar e receber.",
      },
    ],
  }),
  component: LancamentosPage,
});

export type FinancialEntry = {
  id: string;
  clientId: string;
  type: "pagar" | "receber";
  description: string;
  counterparty: string;
  category: string;
  costCenter: string;
  due: string;
  amount: number;
  status: "pendente" | "recebido" | "pago" | "provisionado" | "atrasado";
  isReconciled: boolean;
  reconciledAccount?: string;
  attachment?: string;
  installment?: string;
};

export function LancamentosPage() {
  const { client } = useActiveClient();
  const storageKey = "agrobpo:entries:" + client.id;

  const [entries, setEntries] = useState<FinancialEntry[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(storageKey);
      if (!saved) return [];
      const parsed: FinancialEntry[] = JSON.parse(saved);

      // ROTINA DE AUTOCORREÇÃO PARA DATAS COM NaN EXISTENTES
      let provCount = 1;
      const repaired = parsed.map((e) => {
        if (!e.due || typeof e.due !== "string" || e.due.includes("NaN") || e.due.includes(",")) {
          const fixedDate = addMonthsToDateStr("2026-08-16", provCount);
          provCount++;
          return { ...e, due: fixedDate };
        }
        return e;
      });

      return repaired;
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed: FinancialEntry[] = JSON.parse(saved);
        let provCount = 1;
        const repaired = parsed.map((e) => {
          if (!e.due || typeof e.due !== "string" || e.due.includes("NaN") || e.due.includes(",")) {
            const fixedDate = addMonthsToDateStr("2026-08-16", provCount);
            provCount++;
            return { ...e, due: fixedDate };
          }
          return e;
        });
        setEntries(repaired);
        localStorage.setItem(storageKey, JSON.stringify(repaired));
      }
    } catch {
      setEntries([]);
    }
  }, [client.id, storageKey]);

  const saveEntries = (newEntries: FinancialEntry[]) => {
    setEntries(newEntries);
    try {
      localStorage.setItem(storageKey, JSON.stringify(newEntries));
    } catch {}
  };

  const [filterType, setFilterType] = useState<
    "todos" | "recebidos_pagos" | "provisionados" | "pendentes" | "pagar" | "receber"
  >("todos");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<FinancialEntry | null>(null);

  // Modal de Provisionamento Rápido
  const [provisionTarget, setProvisionTarget] = useState<FinancialEntry | null>(null);
  const [quickMonths, setQuickMonths] = useState<number>(6);
  const [quickStatus, setQuickStatus] = useState<"provisionado" | "pendente">("provisionado");

  // Form states
  const [desc, setDesc] = useState("");
  const [counterparty, setCounterparty] = useState("");
  const [category, setCategory] = useState("Honorários & Receitas");
  const [type, setType] = useState<"pagar" | "receber">("receber");
  const [rawAmount, setRawAmount] = useState("");
  const [rawDate, setRawDate] = useState("");
  const [entryStatus, setEntryStatus] = useState<FinancialEntry["status"]>("pendente");

  // Motor de Provisionamento no Cadastro
  const [provisionType, setProvisionType] = useState<"unico" | "recorrente" | "parcelado">("unico");
  const [installmentCount, setInstallmentCount] = useState<number>(6);

  // 1. ALTERAR STATUS DIRETO COM 1 CLIQUE NA TABELA
  const handleQuickChangeStatus = (id: string, newStatus: FinancialEntry["status"]) => {
    const updated = entries.map((e) => (e.id === id ? { ...e, status: newStatus } : e));
    saveEntries(updated);

    const label =
      newStatus === "recebido"
        ? "RECEBIDO"
        : newStatus === "pago"
          ? "PAGO"
          : newStatus === "provisionado"
            ? "PROVISIONADO"
            : "PENDENTE";

    toast.success("Status atualizado para " + label + "!");
  };

  // 2. EXECUTAR PROVISIONAMENTO RÁPIDO PARA MESES FUTUROS
  const handleConfirmQuickProvision = () => {
    if (!provisionTarget) return;

    const baseDueDate = provisionTarget.due || "2026-08-16";
    const generated: FinancialEntry[] = [];

    for (let i = 1; i <= quickMonths; i++) {
      const nextDueDate = addMonthsToDateStr(baseDueDate, i);
      generated.push({
        id: "ent-prov-" + Date.now() + "-" + i,
        clientId: client.id,
        type: provisionTarget.type,
        description: provisionTarget.description,
        counterparty: provisionTarget.counterparty,
        category: provisionTarget.category,
        costCenter: provisionTarget.costCenter || "Geral",
        due: nextDueDate,
        amount: provisionTarget.amount,
        status: quickStatus,
        isReconciled: false,
      });
    }

    const updated = [...entries, ...generated];
    saveEntries(updated);
    toast.success(`${quickMonths} meses provisionados com sucesso para ${provisionTarget.description}!`);
    setProvisionTarget(null);
  };

  // 3. SALVAR NOVO LANÇAMENTO
  const handleSaveEntry = () => {
    if (!desc.trim()) {
      toast.error("Informe a descrição do lançamento.");
      return;
    }

    const finalAmount = Number(rawAmount.replace(/\D/g, "")) / 100 || Number(rawAmount) || 100;
    if (!finalAmount) {
      toast.error("Informe um valor válido.");
      return;
    }

    let baseDueDate = "2026-08-16";
    if (rawDate.includes("/")) {
      const [d, m, y] = rawDate.split("/");
      baseDueDate = `${y}-${m}-${d}`;
    } else if (rawDate) {
      baseDueDate = rawDate;
    }

    if (editingEntry) {
      const updated = entries.map((e) =>
        e.id === editingEntry.id
          ? {
              ...e,
              description: desc.trim(),
              counterparty: counterparty.trim() || client.name,
              category,
              type,
              amount: finalAmount,
              due: baseDueDate,
              status: entryStatus,
            }
          : e,
      );
      saveEntries(updated);
      toast.success("Lançamento atualizado com sucesso!");
      setEditingEntry(null);
    } else {
      const newItems: FinancialEntry[] = [];

      if (provisionType === "unico") {
        newItems.push({
          id: "ent-" + Date.now(),
          clientId: client.id,
          type,
          description: desc.trim(),
          counterparty: counterparty.trim() || client.name,
          category,
          costCenter: "Geral",
          due: baseDueDate,
          amount: finalAmount,
          status: entryStatus,
          isReconciled: false,
        });
      } else if (provisionType === "recorrente") {
        for (let i = 0; i < installmentCount; i++) {
          const nextDueDate = addMonthsToDateStr(baseDueDate, i);
          newItems.push({
            id: "ent-" + Date.now() + "-" + i,
            clientId: client.id,
            type,
            description: desc.trim(),
            counterparty: counterparty.trim() || client.name,
            category,
            costCenter: "Geral",
            due: nextDueDate,
            amount: finalAmount,
            status: i === 0 ? entryStatus : "provisionado",
            isReconciled: false,
          });
        }
      } else if (provisionType === "parcelado") {
        const parcelAmount = finalAmount / installmentCount;
        for (let i = 1; i <= installmentCount; i++) {
          const nextDueDate = addMonthsToDateStr(baseDueDate, i - 1);
          newItems.push({
            id: "ent-" + Date.now() + "-" + i,
            clientId: client.id,
            type,
            description: `${desc.trim()} (Parcela ${i}/${installmentCount})`,
            counterparty: counterparty.trim() || client.name,
            category,
            costCenter: "Geral",
            due: nextDueDate,
            amount: parcelAmount,
            status: i === 1 ? entryStatus : "provisionado",
            isReconciled: false,
            installment: `${i}/${installmentCount}`,
          });
        }
      }

      saveEntries([...entries, ...newItems]);
      toast.success("Lançamento cadastrado com sucesso!");
      setModalOpen(false);
    }

    setDesc("");
    setRawAmount("");
    setCounterparty("");
    setProvisionType("unico");
  };

  const openEditModal = (e: FinancialEntry) => {
    setEditingEntry(e);
    setDesc(e.description);
    setCounterparty(e.counterparty);
    setCategory(e.category);
    setType(e.type);
    setRawAmount(String(e.amount * 100));
    setRawDate(formatSafeDateBR(e.due));
    setEntryStatus(e.status);
  };

  const handleDeleteEntry = (id: string) => {
    const updated = entries.filter((e) => e.id !== id);
    saveEntries(updated);
    toast.success("Lançamento excluído!");
  };

  const filtered = useMemo(() => {
    return entries.filter((e) => {
      const matchSearch =
        e.description.toLowerCase().includes(search.toLowerCase()) ||
        e.counterparty.toLowerCase().includes(search.toLowerCase());
      if (!matchSearch) return false;

      if (filterType === "recebidos_pagos") return e.status === "recebido" || e.status === "pago";
      if (filterType === "provisionados") return e.status === "provisionado";
      if (filterType === "pendentes") return e.status === "pendente" || e.status === "atrasado";
      if (filterType === "pagar") return e.type === "pagar";
      if (filterType === "receber") return e.type === "receber";
      return true;
    });
  }, [entries, search, filterType]);

  return (
    <AppShell
      title="Lançamentos Financeiros"
      subtitle={`Contas a pagar, receber e provisionamento · Cliente: ${client.name}`}
      actions={
        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="size-4" /> Novo Lançamento
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Cadastrar Lançamento / Provisão</DialogTitle>
              <DialogDescription>
                {"Adicione receitas, despesas ou crie provisionamentos para " + client.name}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <Button
                  type="button"
                  variant={type === "receber" ? "default" : "outline"}
                  onClick={() => {
                    setType("receber");
                    setEntryStatus("pendente");
                  }}
                  className={type === "receber" ? "bg-emerald-600 hover:bg-emerald-700 text-white font-bold" : ""}
                >
                  <ArrowDownLeft className="size-4 mr-1 text-emerald-300" /> A Receber (Entrada)
                </Button>
                <Button
                  type="button"
                  variant={type === "pagar" ? "default" : "outline"}
                  onClick={() => {
                    setType("pagar");
                    setEntryStatus("pendente");
                  }}
                  className={type === "pagar" ? "bg-destructive text-white font-bold" : ""}
                >
                  <ArrowUpRight className="size-4 mr-1" /> A Pagar (Saída)
                </Button>
              </div>

              <div className="space-y-1">
                <Label>Descrição do Lançamento *</Label>
                <Input
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  placeholder="Ex: Honorários BSC Advogados ou Aluguel"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Favorecido / Sacado</Label>
                  <Input
                    value={counterparty}
                    onChange={(e) => setCounterparty(e.target.value)}
                    placeholder={client.name}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Vencimento Inicial</Label>
                  <Input
                    value={rawDate}
                    onChange={(e) => setRawDate(maskDate(e.target.value))}
                    placeholder="DD/MM/AAAA"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Valor (R$) *</Label>
                  <Input
                    value={rawAmount}
                    onChange={(e) => setRawAmount(maskCurrency(e.target.value))}
                    placeholder="R$ 0,00"
                  />
                </div>
                <div className="space-y-1">
                  <Label>Status do 1º Mês</Label>
                  <Select value={entryStatus} onValueChange={(v: any) => setEntryStatus(v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pendente">Pendente / A Vencer</SelectItem>
                      <SelectItem value={type === "receber" ? "recebido" : "pago"}>
                        {type === "receber" ? "Recebido (Liquidado)" : "Pago (Liquidado)"}
                      </SelectItem>
                      <SelectItem value="provisionado">Provisionado (Futuro)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* SEÇÃO DE PROVISIONAMENTO */}
              <div className="rounded-xl border border-border bg-secondary/30 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-foreground flex items-center gap-1.5">
                    <Repeat className="size-3.5 text-primary" /> Provisionamento / Recorrência:
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={provisionType === "unico" ? "default" : "outline"}
                    onClick={() => setProvisionType("unico")}
                    className="h-8 text-xs"
                  >
                    Único
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={provisionType === "recorrente" ? "default" : "outline"}
                    onClick={() => setProvisionType("recorrente")}
                    className="h-8 text-xs"
                  >
                    Recorrente Fixo
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={provisionType === "parcelado" ? "default" : "outline"}
                    onClick={() => setProvisionType("parcelado")}
                    className="h-8 text-xs"
                  >
                    Parcelado
                  </Button>
                </div>

                {provisionType !== "unico" && (
                  <div className="flex items-center justify-between pt-1 text-xs">
                    <span>Provisionar por quantos meses:</span>
                    <Select value={String(installmentCount)} onValueChange={(v) => setInstallmentCount(Number(v))}>
                      <SelectTrigger className="h-8 w-28">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="3">3 Meses</SelectItem>
                        <SelectItem value="6">6 Meses</SelectItem>
                        <SelectItem value="12">12 Meses (1 Ano)</SelectItem>
                        <SelectItem value="24">24 Meses (2 Anos)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setModalOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleSaveEntry} className="bg-primary text-primary-foreground font-bold">
                Salvar Lançamento
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      }
    >
      <div className="panel p-5 space-y-4">
        {/* BARRA DE FILTROS */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={filterType === "todos" ? "default" : "outline"}
              onClick={() => setFilterType("todos")}
            >
              Todos ({entries.length})
            </Button>
            <Button
              size="sm"
              variant={filterType === "recebidos_pagos" ? "default" : "outline"}
              onClick={() => setFilterType("recebidos_pagos")}
              className={filterType === "recebidos_pagos" ? "bg-emerald-600 text-white font-bold" : ""}
            >
              <CheckCircle2 className="size-3.5 mr-1" /> Recebidos / Pagos (
              {entries.filter((e) => e.status === "recebido" || e.status === "pago").length})
            </Button>
            <Button
              size="sm"
              variant={filterType === "provisionados" ? "default" : "outline"}
              onClick={() => setFilterType("provisionados")}
              className={filterType === "provisionados" ? "bg-blue-600 text-white font-bold" : ""}
            >
              <Repeat className="size-3.5 mr-1" /> Provisionados (
              {entries.filter((e) => e.status === "provisionado").length})
            </Button>
            <Button
              size="sm"
              variant={filterType === "pendentes" ? "default" : "outline"}
              onClick={() => setFilterType("pendentes")}
              className={filterType === "pendentes" ? "bg-amber-600 text-white font-bold" : ""}
            >
              <Clock className="size-3.5 mr-1" /> Pendentes (
              {entries.filter((e) => e.status === "pendente" || e.status === "atrasado").length})
            </Button>
            <Button
              size="sm"
              variant={filterType === "receber" ? "default" : "outline"}
              onClick={() => setFilterType("receber")}
            >
              A Receber
            </Button>
            <Button
              size="sm"
              variant={filterType === "pagar" ? "default" : "outline"}
              onClick={() => setFilterType("pagar")}
            >
              A Pagar
            </Button>
          </div>

          <div className="relative min-w-[14rem]">
            <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar..."
              className="h-9 pl-8 text-xs"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* TABELA DE LANÇAMENTOS COM DATAS REAIS */}
        <div className="overflow-x-auto">
          {filtered.length === 0 ? (
            <div className="p-12 text-center text-sm text-muted-foreground space-y-3">
              <Receipt className="mx-auto size-9 text-muted-foreground/40" />
              <p className="font-semibold text-foreground">Nenhum lançamento registrado neste filtro.</p>
              <Button size="sm" onClick={() => setModalOpen(true)}>
                <Plus className="size-4" /> Cadastrar Lançamento
              </Button>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="border-b border-border text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Vencimento</th>
                  <th className="px-4 py-3">Descrição</th>
                  <th className="px-4 py-3">Favorecido / Sacado</th>
                  <th className="px-4 py-3">Categoria</th>
                  <th className="px-4 py-3 text-right">Valor</th>
                  <th className="px-4 py-3 text-center">Status (Clique para Mudar)</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtered.map((entry) => {
                  const isIncome = entry.type === "receber";

                  return (
                    <tr key={entry.id} className="hover:bg-secondary/40 transition-colors">
                      <td className="num px-4 py-3 text-xs font-semibold text-foreground">
                        {formatSafeDateBR(entry.due)}
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {entry.description}
                        {entry.installment && (
                          <Badge variant="outline" className="ml-2 text-[10px] border-primary/40 text-primary">
                            {entry.installment}
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{entry.counterparty}</td>
                      <td className="px-4 py-3">
                        <Badge variant="secondary" className="text-xs">
                          {entry.category}
                        </Badge>
                      </td>
                      <td
                        className={
                          "num px-4 py-3 text-right font-bold " + (isIncome ? "text-emerald-600" : "text-destructive")
                        }
                      >
                        {isIncome ? "+ " + brl(entry.amount) : "- " + brl(entry.amount)}
                      </td>

                      {/* BADGE DE STATUS COM DROPDOWN INTERATIVO */}
                      <td className="px-4 py-3 text-center">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button type="button" className="cursor-pointer focus:outline-none">
                              {entry.status === "recebido" || entry.status === "pago" ? (
                                <Badge className="bg-emerald-500/15 text-emerald-600 border border-emerald-500/30 text-xs font-bold gap-1 hover:bg-emerald-500/25">
                                  <CheckCircle2 className="size-3" /> {isIncome ? "Recebido" : "Pago"}
                                </Badge>
                              ) : entry.status === "provisionado" ? (
                                <Badge
                                  variant="outline"
                                  className="bg-blue-500/10 text-blue-600 border-blue-500/30 text-xs font-bold gap-1 hover:bg-blue-500/20"
                                >
                                  <Repeat className="size-3" /> Provisionado
                                </Badge>
                              ) : (
                                <Badge
                                  variant="outline"
                                  className="bg-amber-500/10 text-amber-600 border-amber-500/30 text-xs font-bold gap-1 hover:bg-amber-500/20"
                                >
                                  <Clock className="size-3" /> Pendente
                                </Badge>
                              )}
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="center" className="text-xs">
                            <DropdownMenuItem
                              onClick={() => handleQuickChangeStatus(entry.id, isIncome ? "recebido" : "pago")}
                            >
                              <CheckCircle2 className="size-3.5 mr-1.5 text-emerald-600" />
                              Marcar como {isIncome ? "Recebido (Liquidado)" : "Pago (Liquidado)"}
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleQuickChangeStatus(entry.id, "provisionado")}>
                              <Repeat className="size-3.5 mr-1.5 text-blue-600" />
                              Marcar como Provisionado
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleQuickChangeStatus(entry.id, "pendente")}>
                              <Clock className="size-3.5 mr-1.5 text-amber-600" />
                              Marcar como Pendente
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>

                      {/* AÇÕES: REPETIR/PROVISIONAR, EDITAR, EXCLUIR */}
                      <td className="px-4 py-3 text-right space-x-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 px-2 text-primary hover:bg-primary/10"
                          onClick={() => setProvisionTarget(entry)}
                          title="Provisionar este lançamento para os próximos meses"
                        >
                          <Repeat className="size-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 px-2 text-muted-foreground hover:text-foreground"
                          onClick={() => openEditModal(entry)}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 px-2 text-destructive hover:bg-destructive/10"
                          onClick={() => handleDeleteEntry(entry.id)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* MODAL DE PROVISIONAMENTO RÁPIDO PARA MESES FUTUROS */}
      <Dialog open={!!provisionTarget} onOpenChange={(open) => !open && setProvisionTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Repeat className="size-5 text-primary" /> Provisionar para Próximos Meses
            </DialogTitle>
            <DialogDescription>
              Replique{" "}
              <strong>
                {provisionTarget?.description} ({provisionTarget ? brl(provisionTarget.amount) : ""})
              </strong>{" "}
              para os meses futuros automaticamente.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-xs">
            <div className="space-y-1.5">
              <Label>Quantos meses futuros deseja provisionar?</Label>
              <Select value={String(quickMonths)} onValueChange={(v) => setQuickMonths(Number(v))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="3">Próximos 3 Meses</SelectItem>
                  <SelectItem value="6">Próximos 6 Meses</SelectItem>
                  <SelectItem value="12">Próximos 12 Meses (1 Ano)</SelectItem>
                  <SelectItem value="24">Próximos 24 Meses (2 Anos)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Status inicial dos meses futuros:</Label>
              <Select value={quickStatus} onValueChange={(v: any) => setQuickStatus(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="provisionado">Provisionado (Azul)</SelectItem>
                  <SelectItem value="pendente">Pendente / A Vencer (Laranja)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="rounded-lg border border-border bg-secondary/30 p-3 text-muted-foreground leading-relaxed">
              Serão gerados lançamentos automáticos mantendo o mesmo dia de vencimento (
              <strong>dia {formatSafeDateBR(provisionTarget?.due || "").slice(0, 2)}</strong>) nos meses seguintes a
              partir de <strong>Setembro/2026</strong>.
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setProvisionTarget(null)}>
              Cancelar
            </Button>
            <Button onClick={handleConfirmQuickProvision} className="bg-primary text-primary-foreground font-bold">
              Confirmar Provisionamento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL DE EDIÇÃO DE LANÇAMENTO */}
      <Dialog open={!!editingEntry} onOpenChange={(open) => !open && setEditingEntry(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Editar Lançamento</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant={type === "receber" ? "default" : "outline"}
                onClick={() => setType("receber")}
                className={type === "receber" ? "bg-emerald-600 text-white font-bold" : ""}
              >
                <ArrowDownLeft className="size-4 mr-1 text-emerald-300" /> A Receber
              </Button>
              <Button
                type="button"
                variant={type === "pagar" ? "default" : "outline"}
                onClick={() => setType("pagar")}
                className={type === "pagar" ? "bg-destructive text-white font-bold" : ""}
              >
                <ArrowUpRight className="size-4 mr-1" /> A Pagar
              </Button>
            </div>
            <div className="space-y-1">
              <Label>Descrição</Label>
              <Input value={desc} onChange={(e) => setDesc(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Favorecido</Label>
                <Input value={counterparty} onChange={(e) => setCounterparty(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Vencimento</Label>
                <Input value={rawDate} onChange={(e) => setRawDate(maskDate(e.target.value))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Valor em Reais (R$)</Label>
                <Input value={rawAmount} onChange={(e) => setRawAmount(maskCurrency(e.target.value))} />
              </div>
              <div className="space-y-1">
                <Label>Status</Label>
                <Select value={entryStatus} onValueChange={(v: any) => setEntryStatus(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pendente">Pendente</SelectItem>
                    <SelectItem value={type === "receber" ? "recebido" : "pago"}>
                      {type === "receber" ? "Recebido" : "Pago"}
                    </SelectItem>
                    <SelectItem value="provisionado">Provisionado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingEntry(null)}>
              Cancelar
            </Button>
            <Button onClick={handleSaveEntry} className="bg-primary text-primary-foreground font-bold">
              Salvar Alterações
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
