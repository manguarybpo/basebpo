import { useState, useEffect, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Filter,
  Paperclip,
  Pencil,
  Plus,
  Receipt,
  Search,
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
import { useActiveClient } from "@/context/client-context";
import { brl, dateBR, maskCurrency, maskDate } from "@/lib/format";

export const Route = createFileRoute("/lancamentos")({
  head: () => ({
    meta: [
      { title: "Lançamentos Financeiros — BPO Flow" },
      {
        name: "description",
        content: "Gestão completa, edição e exclusão de contas a pagar e receber.",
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
  status: "aberto" | "pago" | "atrasado";
  isReconciled: boolean;
  reconciledAccount?: string;
  attachment?: string | undefined;
};

const marketCommodities = [
  { id: "soja", name: "Soja (Cepea Paranaguá)", unit: "sc 60kg", price: 151.36 },
  { id: "milho", name: "Milho (Cepea Campinas)", unit: "sc 60kg", price: 68.5 },
  { id: "boi", name: "Boi Gordo (@ B3)", unit: "@ arroba", price: 318.5 },
  { id: "cafe", name: "Café Arábica (Cepea)", unit: "sc 60kg", price: 1815.45 },
  { id: "dolar", name: "Dólar Comercial (USD)", unit: "USD", price: 5.17 },
];

export function LancamentosPage() {
  const { client } = useActiveClient();
  const storageKey = `agrobpo:entries:${client.id}`;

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

  const [filterType, setFilterType] = useState<"todos" | "conciliados" | "pendentes" | "pagar" | "receber">("todos");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<FinancialEntry | null>(null);

  // Form states
  const [desc, setDesc] = useState("");
  const [counterparty, setCounterparty] = useState("");
  const [category, setCategory] = useState("Insumos & Operacional");
  const [type, setType] = useState<"pagar" | "receber">("pagar");
  const [rawAmount, setRawAmount] = useState("");
  const [rawDate, setRawDate] = useState("");
  const [attachmentName, setAttachmentName] = useState<string>("");
  const [isDragging, setIsDragging] = useState(false);

  const handleSaveEntry = () => {
    if (!desc.trim()) {
      toast.error("Informe a descrição do lançamento.");
      return;
    }

    const finalAmount = Number(rawAmount.replace(/\D/g, "")) / 100;
    if (!finalAmount) {
      toast.error("Informe um valor válido.");
      return;
    }

    if (editingEntry) {
      const updated = entries.map((e) =>
        e.id === editingEntry.id
          ? {
              ...e,
              description: desc.trim(),
              counterparty: counterparty.trim() || "Diversos",
              category,
              type,
              amount: finalAmount,
              due: rawDate.includes("/") ? rawDate.split("/").reverse().join("-") : rawDate,
              attachment: attachmentName || e.attachment,
            }
          : e,
      );
      saveEntries(updated);
      toast.success("Lançamento atualizado com sucesso!");
      setEditingEntry(null);
    } else {
      const newEntry: FinancialEntry = {
        id: `ent-${Date.now()}`,
        clientId: client.id,
        type,
        description: desc.trim(),
        counterparty: counterparty.trim() || "Diversos",
        category,
        costCenter: "Geral",
        due: rawDate.includes("/") ? rawDate.split("/").reverse().join("-") : new Date().toISOString().slice(0, 10),
        amount: finalAmount,
        status: "aberto",
        isReconciled: false,
        attachment: attachmentName || undefined,
      };
      saveEntries([newEntry, ...entries]);
      toast.success("Lançamento cadastrado com sucesso!");
      setModalOpen(false);
    }

    setDesc("");
    setRawAmount("");
    setCounterparty("");
    setAttachmentName("");
  };

  const openEditModal = (e: FinancialEntry) => {
    setEditingEntry(e);
    setDesc(e.description);
    setCounterparty(e.counterparty);
    setCategory(e.category);
    setType(e.type);
    setRawAmount(String(e.amount * 100));
    setRawDate(dateBR(e.due));
    setAttachmentName(e.attachment || "");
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

      if (filterType === "conciliados") return e.isReconciled;
      if (filterType === "pendentes") return !e.isReconciled;
      if (filterType === "pagar") return e.type === "pagar";
      if (filterType === "receber") return e.type === "receber";
      return true;
    });
  }, [entries, search, filterType]);

  return (
    <AppShell
      title="Lançamentos Financeiros"
      subtitle={`Contas a pagar e a receber · Cliente: ${client.name}`}
      actions={
        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="size-4" /> Novo Lançamento
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Cadastrar Lançamento</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="grid grid-cols-2 gap-3">
                <Button
                  type="button"
                  variant={type === "pagar" ? "default" : "outline"}
                  onClick={() => setType("pagar")}
                >
                  <ArrowUpRight className="size-4 text-destructive" /> A Pagar
                </Button>
                <Button
                  type="button"
                  variant={type === "receber" ? "default" : "outline"}
                  onClick={() => setType("receber")}
                >
                  <ArrowDownLeft className="size-4 text-success" /> A Receber
                </Button>
              </div>
              <div className="space-y-1">
                <Label>Descrição *</Label>
                <Input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Ex: Pagamento Energia" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Favorecido</Label>
                  <Input
                    value={counterparty}
                    onChange={(e) => setCounterparty(e.target.value)}
                    placeholder="Fornecedor..."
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
              <div className="space-y-1">
                <Label>Valor em Reais (R$) *</Label>
                <Input
                  value={rawAmount}
                  onChange={(e) => setRawAmount(maskCurrency(e.target.value))}
                  placeholder="R$ 0,00"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setModalOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleSaveEntry}>Salvar Título</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      }
    >
      <div className="panel p-5 space-y-4">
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
              variant={filterType === "conciliados" ? "default" : "outline"}
              onClick={() => setFilterType("conciliados")}
              className={filterType === "conciliados" ? "bg-emerald-600 text-white" : ""}
            >
              <CheckCircle2 className="size-3.5 mr-1" /> Conciliados ({entries.filter((e) => e.isReconciled).length})
            </Button>
            <Button
              size="sm"
              variant={filterType === "pendentes" ? "default" : "outline"}
              onClick={() => setFilterType("pendentes")}
              className={filterType === "pendentes" ? "bg-amber-600 text-white" : ""}
            >
              <Clock className="size-3.5 mr-1" /> Pendentes ({entries.filter((e) => !e.isReconciled).length})
            </Button>
            <Button
              size="sm"
              variant={filterType === "pagar" ? "default" : "outline"}
              onClick={() => setFilterType("pagar")}
            >
              A Pagar
            </Button>
            <Button
              size="sm"
              variant={filterType === "receber" ? "default" : "outline"}
              onClick={() => setFilterType("receber")}
            >
              A Receber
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

        <div className="overflow-x-auto">
          {filtered.length === 0 ? (
            <div className="p-12 text-center text-sm text-muted-foreground space-y-3">
              <Receipt className="mx-auto size-9 text-muted-foreground/40" />
              <p className="font-semibold text-foreground">Nenhum lançamento registrado.</p>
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
                  <th className="px-4 py-3">Favorecido</th>
                  <th className="px-4 py-3">Categoria</th>
                  <th className="px-4 py-3 text-right">Valor</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtered.map((entry) => (
                  <tr key={entry.id} className="hover:bg-secondary/40">
                    <td className="num px-4 py-3 text-xs text-muted-foreground">{dateBR(entry.due)}</td>
                    <td className="px-4 py-3 font-medium">{entry.description}</td>
                    <td className="px-4 py-3 text-muted-foreground">{entry.counterparty}</td>
                    <td className="px-4 py-3">
                      <Badge variant="secondary" className="text-xs">
                        {entry.category}
                      </Badge>
                    </td>
                    <td
                      className={`num px-4 py-3 text-right font-bold ${entry.type === "receber" ? "text-success" : ""}`}
                    >
                      {brl(entry.amount)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {entry.isReconciled ? (
                        <Badge className="bg-emerald-500/15 text-emerald-600 border border-emerald-500/30 text-xs">
                          Conciliado
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/30 text-xs">
                          Pendente
                        </Badge>
                      )}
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
                        className="h-8 px-2 text-destructive"
                        onClick={() => handleDeleteEntry(entry.id)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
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
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <Button type="button" variant={type === "pagar" ? "default" : "outline"} onClick={() => setType("pagar")}>
                <ArrowUpRight className="size-4 text-destructive" /> A Pagar
              </Button>
              <Button
                type="button"
                variant={type === "receber" ? "default" : "outline"}
                onClick={() => setType("receber")}
              >
                <ArrowDownLeft className="size-4 text-success" /> A Receber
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
            <div className="space-y-1">
              <Label>Valor em Reais (R$)</Label>
              <Input value={rawAmount} onChange={(e) => setRawAmount(maskCurrency(e.target.value))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingEntry(null)}>
              Cancelar
            </Button>
            <Button onClick={handleSaveEntry}>Salvar Alterações</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
