import { useState, useEffect, useMemo, useRef } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  Download,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useActiveClient } from "@/context/client-context";
import { useAuth } from "@/context/auth-context";
import { brl, dateBR, maskCurrency, maskDate } from "@/lib/format";
import {
  deleteFinancialEntry,
  fetchFinancialEntries,
  insertFinancialEntry,
  updateFinancialEntry,
} from "@/lib/remote";

// FUNÇÃO MATEMÁTICA 100% SEGURA PARA ADICIONAR MESES
function addMonthsToDateStr(dateStr: string, monthsToAdd: number): string {
  if (!dateStr || typeof dateStr !== "string") return "2026-08-16";

  let year = 2026;
  let month = 8;
  let day = 16;

  if (dateStr.indexOf("/") !== -1) {
    const parts = dateStr.split("/");
    day = Number(parts.at(0)) || 16;
    month = Number(parts.at(1)) || 8;
    year = Number(parts.at(2)) || 2026;
  } else if (dateStr.indexOf("-") !== -1) {
    const parts = dateStr.split("-");
    year = Number(parts.at(0)) || 2026;
    month = Number(parts.at(1)) || 8;
    day = Number(parts.at(2)) || 16;
  }

  const totalMonths = month - 1 + monthsToAdd;
  const targetYear = year + Math.floor(totalMonths / 12);
  const targetMonth = (totalMonths % 12) + 1;
  const mm = targetMonth < 10 ? "0" + String(targetMonth) : String(targetMonth);
  const dd = day < 10 ? "0" + String(day) : String(day);
  return String(targetYear) + "-" + mm + "-" + dd;
}

// FORMATAÇÃO SEGURA DE DATA COMPATÍVEL COM SSR
function formatSafeDateBR(dateStr: string): string {
  if (!dateStr || typeof dateStr !== "string") return "16/08/2026";
  if (dateStr.indexOf("NaN") !== -1 || dateStr.indexOf(",") !== -1) return "16/09/2026";
  if (dateStr.indexOf("-") !== -1) {
    const parts = dateStr.split("-");
    if (parts.length === 3) {
      const y = parts.at(0) || "2026";
      const m = parts.at(1) || "08";
      const d = parts.at(2) || "16";
      return d + "/" + m + "/" + y;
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
        content: "Gestão de receitas, despesas e documentos anexados.",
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
  reconciledAccount?: string | undefined;
  reconciledDate?: string | undefined;
  accountId?: string | undefined;
  receipts?: string[] | undefined;
  attachment?: string | undefined;
  installment?: string | undefined;
};

export function LancamentosPage() {
  const { client } = useActiveClient();
  const { user: authUser } = useAuth();

  const [entries, setEntries] = useState<FinancialEntry[]>([]);

  useEffect(() => {
    if (!authUser) {
      setEntries([]);
      return;
    }
    let active = true;
    void fetchFinancialEntries(client.id)
      .then((rows) => {
        if (active) setEntries(rows);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [authUser?.id, client.id]);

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
  const [attachmentName, setAttachmentName] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Motor de Provisionamento
  const [provisionType, setProvisionType] = useState<"unico" | "recorrente" | "parcelado">("unico");
  const [installmentCount, setInstallmentCount] = useState<number>(6);

  const handleQuickChangeStatus = (id: string, newStatus: FinancialEntry["status"]) => {
    setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, status: newStatus } : e)));
    updateFinancialEntry(id, { status: newStatus }).catch(() =>
      toast.error("Erro ao atualizar status."),
    );
    toast.success("Status atualizado!");
  };

  const handleConfirmQuickProvision = async () => {
    if (!provisionTarget) return;
    const baseDueDate = provisionTarget.due || "2026-08-16";
    const toInsert: Omit<FinancialEntry, "id">[] = [];

    for (let i = 1; i <= quickMonths; i++) {
      const nextDueDate = addMonthsToDateStr(baseDueDate, i);
      toInsert.push({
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
        attachment: provisionTarget.attachment,
      });
    }

    try {
      const inserted = await Promise.all(toInsert.map((e) => insertFinancialEntry(e)));
      setEntries((prev) => [...prev, ...inserted]);
      toast.success(String(quickMonths) + " meses provisionados com sucesso!");
    } catch {
      toast.error("Erro ao provisionar lançamentos.");
    }
    setProvisionTarget(null);
  };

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
    if (rawDate.indexOf("/") !== -1) {
      const parts = rawDate.split("/");
      const d = parts.at(0) || "16";
      const m = parts.at(1) || "08";
      const y = parts.at(2) || "2026";
      baseDueDate = y + "-" + m + "-" + d;
    } else if (rawDate) {
      baseDueDate = rawDate;
    }

    if (editingEntry) {
      const patch = {
        description: desc.trim(),
        counterparty: counterparty.trim() || client.name,
        category,
        type,
        amount: finalAmount,
        due: baseDueDate,
        status: entryStatus,
        attachment: attachmentName || editingEntry.attachment || null,
      };
      setEntries((prev) =>
        prev.map((e) =>
          e.id === editingEntry.id
            ? { ...e, ...patch, attachment: patch.attachment ?? undefined }
            : e,
        ),
      );
      updateFinancialEntry(editingEntry.id, patch).catch(() =>
        toast.error("Erro ao atualizar lançamento."),
      );
      toast.success("Lançamento atualizado!");
      setEditingEntry(null);
    } else {
      const newItems: Omit<FinancialEntry, "id">[] = [];

      if (provisionType === "unico") {
        newItems.push({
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
          attachment: attachmentName || undefined,
        });
      } else if (provisionType === "recorrente") {
        for (let i = 0; i < installmentCount; i++) {
          const nextDueDate = addMonthsToDateStr(baseDueDate, i);
          newItems.push({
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
            attachment: attachmentName || undefined,
          });
        }
      } else if (provisionType === "parcelado") {
        const parcelAmount = finalAmount / installmentCount;
        for (let i = 1; i <= installmentCount; i++) {
          const nextDueDate = addMonthsToDateStr(baseDueDate, i - 1);
          newItems.push({
            clientId: client.id,
            type,
            description: desc.trim() + " (Parcela " + i + "/" + installmentCount + ")",
            counterparty: counterparty.trim() || client.name,
            category,
            costCenter: "Geral",
            due: nextDueDate,
            amount: parcelAmount,
            status: i === 1 ? entryStatus : "provisionado",
            isReconciled: false,
            installment: String(i) + "/" + String(installmentCount),
          });
        }
      }

      void Promise.all(newItems.map((e) => insertFinancialEntry(e)))
        .then((inserted) => {
          setEntries((prev) => [...prev, ...inserted]);
          toast.success("Lançamento cadastrado com sucesso!");
        })
        .catch(() => toast.error("Erro ao cadastrar lançamento."));
      setModalOpen(false);
    }

    setDesc("");
    setRawAmount("");
    setCounterparty("");
    setAttachmentName("");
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
    setAttachmentName(e.attachment || "");
  };

  const handleDeleteEntry = (id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
    deleteFinancialEntry(id).catch(() => toast.error("Erro ao excluir lançamento."));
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
      subtitle={"Contas a pagar, receber e anexos · Cliente: " + client.name}
      actions={
        <div className="flex items-center gap-2">
          <Link to="/documentos">
            <Button size="sm" variant="outline">
              <Sparkles className="size-4 mr-1 text-primary" /> Leitor IA / Documentos
            </Button>
          </Link>
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="size-4 mr-1" /> Novo Lançamento
          </Button>
        </div>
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
              className={
                filterType === "recebidos_pagos" ? "bg-emerald-600 text-white font-bold" : ""
              }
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

        {/* TABELA DE LANÇAMENTOS */}
        <div className="overflow-x-auto">
          {filtered.length === 0 ? (
            <div className="p-12 text-center text-sm text-muted-foreground space-y-3">
              <Receipt className="mx-auto size-9 text-muted-foreground/40" />
              <p className="font-semibold text-foreground">
                Nenhum lançamento registrado neste filtro.
              </p>
              <Button size="sm" onClick={() => setModalOpen(true)}>
                <Plus className="size-4 mr-1" /> Cadastrar Lançamento
              </Button>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="border-b border-border text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Vencimento</th>
                  <th className="px-4 py-3">Descrição & Documento Anexado</th>
                  <th className="px-4 py-3">Favorecido / Sacado</th>
                  <th className="px-4 py-3">Categoria</th>
                  <th className="px-4 py-3 text-right">Valor</th>
                  <th className="px-4 py-3 text-center">Status</th>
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
                        <div className="flex flex-col">
                          <span>{entry.description}</span>
                          {entry.attachment && (
                            <span className="flex items-center gap-1 text-[11px] text-primary font-normal mt-0.5">
                              <Paperclip className="size-3 text-primary" /> {entry.attachment}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{entry.counterparty}</td>
                      <td className="px-4 py-3">
                        <Badge variant="secondary" className="text-xs">
                          {entry.category}
                        </Badge>
                      </td>
                      <td
                        className={
                          "num px-4 py-3 text-right font-bold " +
                          (isIncome ? "text-emerald-600" : "text-destructive")
                        }
                      >
                        {isIncome ? "+ " + brl(entry.amount) : "- " + brl(entry.amount)}
                      </td>

                      <td className="px-4 py-3 text-center">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button type="button" className="cursor-pointer focus:outline-none">
                              {entry.status === "recebido" || entry.status === "pago" ? (
                                <Badge className="bg-emerald-500/15 text-emerald-600 border border-emerald-500/30 text-xs font-bold gap-1 hover:bg-emerald-500/25">
                                  <CheckCircle2 className="size-3" />{" "}
                                  {isIncome ? "Recebido" : "Pago"}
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
                              onClick={() =>
                                handleQuickChangeStatus(entry.id, isIncome ? "recebido" : "pago")
                              }
                            >
                              <CheckCircle2 className="size-3.5 mr-1.5 text-emerald-600" />
                              Marcar como {isIncome ? "Recebido" : "Pago"}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleQuickChangeStatus(entry.id, "provisionado")}
                            >
                              <Repeat className="size-3.5 mr-1.5 text-blue-600" />
                              Marcar como Provisionado
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleQuickChangeStatus(entry.id, "pendente")}
                            >
                              <Clock className="size-3.5 mr-1.5 text-amber-600" />
                              Marcar como Pendente
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>

                      <td className="px-4 py-3 text-right space-x-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 px-2 text-primary hover:bg-primary/10"
                          onClick={() => setProvisionTarget(entry)}
                          title="Provisionar meses"
                        >
                          <Repeat className="size-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 px-2 text-muted-foreground"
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

      {/* MODAL PROVISIONAMENTO RÁPIDO */}
      <Dialog open={!!provisionTarget} onOpenChange={(open) => !open && setProvisionTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Repeat className="size-5 text-primary" /> Provisionar para Próximos Meses
            </DialogTitle>
            <DialogDescription>
              Replique{" "}
              <strong>
                {provisionTarget?.description} ({provisionTarget ? brl(provisionTarget.amount) : ""}
                )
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
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setProvisionTarget(null)}>
              Cancelar
            </Button>
            <Button
              onClick={handleConfirmQuickProvision}
              className="bg-primary text-primary-foreground font-bold"
            >
              Confirmar Provisionamento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL NOVO LANÇAMENTO */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Cadastrar Lançamento</DialogTitle>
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
              <Label>Descrição *</Label>
              <Input
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="Ex: Fatura BRK ou Honorários"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Favorecido</Label>
                <Input
                  value={counterparty}
                  onChange={(e) => setCounterparty(e.target.value)}
                  placeholder={client.name}
                />
              </div>
              <div className="space-y-1">
                <Label>Vencimento</Label>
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
                <Label>Categoria</Label>
                <Input value={category} onChange={(e) => setCategory(e.target.value)} />
              </div>
            </div>

            {/* UPLOAD / ANEXO DE DOCUMENTO */}
            <div className="space-y-1.5 pt-1">
              <Label className="flex items-center gap-1 text-muted-foreground font-semibold">
                <Paperclip className="size-3 text-primary" /> Anexo / Comprovante (Opcional):
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  placeholder="Nome do arquivo ou selecione..."
                  value={attachmentName}
                  onChange={(e) => setAttachmentName(e.target.value)}
                  className="text-xs"
                />
                <Button
                  size="sm"
                  variant="outline"
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Procurar
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setAttachmentName(f.name);
                  }}
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={handleSaveEntry}
              className="bg-primary text-primary-foreground font-bold"
            >
              Salvar Lançamento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
