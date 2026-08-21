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
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      setEntries(saved ? JSON.parse(saved) : []);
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

  // Form states
  const [desc, setDesc] = useState("");
  const [counterparty, setCounterparty] = useState("");
  const [category, setCategory] = useState("Honorários & Receitas");
  const [type, setType] = useState<"pagar" | "receber">("receber");
  const [rawAmount, setRawAmount] = useState("");
  const [rawDate, setRawDate] = useState("");
  const [entryStatus, setEntryStatus] = useState<FinancialEntry["status"]>("pendente");

  // Motor de Provisionamento / Parcelamento
  const [provisionType, setProvisionType] = useState<"unico" | "recorrente" | "parcelado">("unico");
  const [installmentCount, setInstallmentCount] = useState<number>(6);

  // 1. ALTERAR STATUS DIRETO COM 1 CLIQUE NA TABELA
  const handleQuickChangeStatus = (id: string, newStatus: FinancialEntry["status"]) => {
    const updated = entries.map((e) => {
      if (e.id === id) {
        return { ...e, status: newStatus };
      }
      return e;
    });
    saveEntries(updated);

    const label =
      newStatus === "recebido"
        ? "RECEBIDO"
        : newStatus === "pago"
          ? "PAGO"
          : newStatus === "provisionado"
            ? "PROVISIONADO"
            : "PENDENTE";

    toast.success("Status atualizado para " + label + " com sucesso!");
  };

  // 2. SALVAR LANÇAMENTO (COM SUPORTE A PROVISIONAMENTO E PARCELAMENTO)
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

    const baseDueDate = rawDate.includes("/")
      ? rawDate.split("/").reverse().join("-")
      : rawDate || new Date().toISOString().slice(0, 10);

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
      } else if (provisionType === "parcelado") {
        const parcelAmount = finalAmount / installmentCount;
        for (let i = 1; i <= installmentCount; i++) {
          const d = new Date(baseDueDate);
          d.setMonth(d.getMonth() + (i - 1));
          newItems.push({
            id: "ent-" + Date.now() + "-" + i,
            clientId: client.id,
            type,
            description: desc.trim() + " (Parcela " + i + "/" + installmentCount + ")",
            counterparty: counterparty.trim() || client.name,
            category,
            costCenter: "Geral",
            due: d.toISOString().slice(0, 10),
            amount: parcelAmount,
            status: i === 1 ? entryStatus : "provisionado",
            isReconciled: false,
            installment: i + "/" + installmentCount,
          });
        }
      } else if (provisionType === "recorrente") {
        for (let i = 1; i <= installmentCount; i++) {
          const d = new Date(baseDueDate);
          d.setMonth(d.getMonth() + (i - 1));
          newItems.push({
            id: "ent-" + Date.now() + "-" + i,
            clientId: client.id,
            type,
            description: desc.trim(),
            counterparty: counterparty.trim() || client.name,
            category,
            costCenter: "Geral",
            due: d.toISOString().slice(0, 10),
            amount: finalAmount,
            status: i === 1 ? entryStatus : "provisionado",
            isReconciled: false,
          });
        }
      }

      saveEntries([...newItems, ...entries]);
      toast.success(
        provisionType === "unico"
          ? "Lançamento cadastrado com sucesso!"
          : newItems.length + " lançamentos provisionados com sucesso!",
      );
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
    setRawDate(dateBR(e.due));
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
      subtitle={"Contas a pagar, receber e provisionamento · Cliente: " + client.name}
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
                  <Label>Valor Total (R$) *</Label>
                  <Input
                    value={rawAmount}
                    onChange={(e) => setRawAmount(maskCurrency(e.target.value))}
                    placeholder="R$ 0,00"
                  />
                </div>
                <div className="space-y-1">
                  <Label>Status Inicial</Label>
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
                    <Repeat className="size-3.5 text-primary" /> Tipo de Provisionamento:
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
                    <span>Número de Meses / Parcelas:</span>
                    <Select value={String(installmentCount)} onValueChange={(v) => setInstallmentCount(Number(v))}>
                      <SelectTrigger className="h-8 w-24">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="2">2x</SelectItem>
                        <SelectItem value="3">3x</SelectItem>
                        <SelectItem value="4">4x</SelectItem>
                        <SelectItem value="5">5x</SelectItem>
                        <SelectItem value="6">6x</SelectItem>
                        <SelectItem value="10">10x</SelectItem>
                        <SelectItem value="12">12x</SelectItem>
                        <SelectItem value="18">18x</SelectItem>
                        <SelectItem value="24">24x</SelectItem>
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

        {/* TABELA DE LANÇAMENTOS */}
        <div className="overflow-x-auto">
          {filtered.length === 0 ? (
            <div className="p-12 text-center text-sm text-muted-foreground space-y-3">
              <Receipt className="mx-auto size-9 text-muted-foreground/40" />
              <p className="font-semibold text-foreground">Nenhum lançamento registrado neste filtro.</p>
              <Button size="sm" onClick={() => setModalOpen(true)}>
                <Plus className="size-4" /> Cadastrar Novo Lançamento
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
                      <td className="num px-4 py-3 text-xs text-muted-foreground">{dateBR(entry.due)}</td>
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

                      {/* BADGE DE STATUS COM DROPDOWN DE MUDANÇA RÁPIDA */}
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

                      <td className="px-4 py-3 text-right space-x-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 px-2 text-primary"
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
