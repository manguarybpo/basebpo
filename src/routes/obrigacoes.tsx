import { useState, useMemo, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileCheck2,
  FilePlus,
  MessageCircle,
  Paperclip,
  Pencil,
  Plus,
  Receipt,
  Search,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { useActiveClient } from "@/context/client-context";
import { brl, dateBR } from "@/lib/format";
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
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/obrigacoes")({
  head: () => ({
    meta: [
      { title: "Obrigações Financeiras — BPO Flow" },
      {
        name: "description",
        content: "Gestão, aprovação, edição, exclusão e envio por WhatsApp de obrigações.",
      },
    ],
  }),
  component: ObrigacoesPage,
});

export type ObligationItem = {
  id: string;
  clientId: string;
  title: string;
  category: "Tributo" | "Folha" | "Fornecedor" | "Financiamento" | "Taxa";
  competence: string;
  due: string;
  amount: number;
  status: "pendente" | "aprovado" | "pago" | "atrasado";
  responsible: string;
  visibleToClient: boolean;
  propertyName?: string;
  docName?: string;
  docKind?: "guia" | "boleto" | "nf" | "outro";
};

export function ObrigacoesPage() {
  const { client } = useActiveClient();
  const storageKey = `agrobpo:obligations_v2:${client.id}`;

  const [obligations, setObligations] = useState<ObligationItem[]>(() => {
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
      if (saved) setObligations(JSON.parse(saved));
    } catch {}
  }, [client.id, storageKey]);

  const saveObligations = (updated: ObligationItem[]) => {
    setObligations(updated);
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated));
    } catch {}
  };

  const [activeTab, setActiveTab] = useState<string>("todas");
  const [editingItem, setEditingItem] = useState<ObligationItem | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [formTitle, setFormTitle] = useState("");
  const [formCategory, setFormCategory] = useState<ObligationItem["category"]>("Fornecedor");
  const [formAmount, setFormAmount] = useState("");
  const [formDue, setFormDue] = useState("");
  const [formCompetence, setFormCompetence] = useState("08/2026");
  const [formStatus, setFormStatus] = useState<ObligationItem["status"]>("pendente");

  const openEditModal = (item: ObligationItem) => {
    setEditingItem(item);
    setFormTitle(item.title);
    setFormCategory(item.category);
    setFormAmount(String(item.amount));
    setFormDue(item.due);
    setFormCompetence(item.competence);
    setFormStatus(item.status);
  };

  const handleSaveEdit = () => {
    if (!editingItem) return;
    const updated = obligations.map((o) =>
      o.id === editingItem.id
        ? {
            ...o,
            title: formTitle.trim(),
            category: formCategory,
            amount: Number(formAmount) || o.amount,
            due: formDue,
            competence: formCompetence,
            status: formStatus,
          }
        : o,
    );
    saveObligations(updated);
    toast.success("Obrigação atualizada com sucesso!");
    setEditingItem(null);
  };

  const handleDelete = (id: string) => {
    const updated = obligations.filter((o) => o.id !== id);
    saveObligations(updated);
    toast.success("Obrigação excluída!");
  };

  const handleTogglePaid = (item: ObligationItem) => {
    const nextStatus = item.status === "pago" ? "pendente" : "pago";
    const updated = obligations.map((o) => (o.id === item.id ? { ...o, status: nextStatus } : o));
    saveObligations(updated);
    toast.success(nextStatus === "pago" ? "Marcada como paga!" : "Reaberta como pendente!");
  };

  // ENVIO FORMATADO DIRETO NO WHATSAPP
  const handleSendWhatsApp = (item: ObligationItem) => {
    const phone = "63999999999"; // Substitui pelo telefone do cliente se cadastrado
    const message =
      `*Olá, ${client.name}! Lembrete do BPO Flow:*\n\n` +
      `📄 *Compromisso:* ${item.title}\n` +
      `💰 *Valor:* ${brl(item.amount)}\n` +
      `📅 *Vencimento:* ${dateBR(item.due)}\n` +
      `📌 *Status:* ${item.status.toUpperCase()}\n\n` +
      `_Por favor, realize o pagamento até a data de vencimento e envie o comprovante._`;

    const url = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank");
    toast.success("Mensagem do WhatsApp gerada com sucesso!");
  };

  const filtered = useMemo(() => {
    if (activeTab === "pendentes") return obligations.filter((o) => o.status === "pendente");
    if (activeTab === "aprovadas") return obligations.filter((o) => o.status === "aprovado");
    if (activeTab === "atrasadas") return obligations.filter((o) => o.status === "atrasado");
    if (activeTab === "pagas") return obligations.filter((o) => o.status === "pago");
    return obligations;
  }, [obligations, activeTab]);

  const totalAberto = obligations.filter((o) => o.status !== "pago").reduce((s, o) => s + o.amount, 0);

  return (
    <AppShell
      title="Obrigações Financeiras"
      subtitle="Prepare, aprove, edite, exclua e envie cobranças no WhatsApp"
      actions={
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs border-primary/40 text-primary py-1 px-3">
            {brl(totalAberto)} em aberto
          </Badge>
          <Button
            size="sm"
            onClick={() => {
              setFormTitle("");
              setFormAmount("");
              setFormDue(new Date().toISOString().slice(0, 10));
              setCreateOpen(true);
            }}
          >
            <Plus className="size-4" /> Nova Obrigação
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
          {[
            { id: "todas", label: "Todas" },
            { id: "pendentes", label: "Pendentes" },
            { id: "aprovadas", label: "Aprovadas" },
            { id: "atrasadas", label: "Atrasadas" },
            { id: "pagas", label: "Pagas" },
          ].map((tab) => (
            <Button
              key={tab.id}
              size="sm"
              variant={activeTab === tab.id ? "default" : "outline"}
              onClick={() => setActiveTab(tab.id)}
              className={activeTab === tab.id ? "bg-emerald-600 hover:bg-emerald-700 text-white" : ""}
            >
              {tab.label} (
              {
                obligations.filter((o) =>
                  tab.id === "todas"
                    ? true
                    : o.status === tab.id.slice(0, -1) ||
                      (tab.id === "pagas" && o.status === "pago") ||
                      (tab.id === "pendentes" && o.status === "pendente"),
                ).length
              }
              )
            </Button>
          ))}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="panel p-5 space-y-4 border border-border hover:border-primary/40 transition-all bg-card"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-sm text-foreground leading-snug">{item.title}</h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    {item.category} · comp. {item.competence} · vence {dateBR(item.due)}
                  </p>
                  {item.propertyName && (
                    <Badge variant="outline" className="text-[10px] border-primary/30 text-primary mt-1">
                      <Building2 className="size-2.5 mr-1" /> {item.propertyName}
                    </Badge>
                  )}
                </div>
                <Badge
                  variant="outline"
                  className={`text-[10px] uppercase font-bold px-2 py-0.5 ${
                    item.status === "pago"
                      ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                      : item.status === "atrasado"
                        ? "bg-destructive/10 text-destructive border-destructive/30"
                        : "bg-amber-500/10 text-amber-600 border-amber-500/30"
                  }`}
                >
                  {item.status}
                </Badge>
              </div>

              <div className="flex items-center justify-between">
                <p className="text-xl font-bold num text-foreground">{brl(item.amount)}</p>
                <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <Eye className="size-3 text-primary" /> visível ao cliente
                </span>
              </div>

              {item.docName ? (
                <div className="rounded-md bg-secondary/40 p-2.5 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-foreground font-medium truncate">
                    <Paperclip className="size-3.5 text-primary shrink-0" />
                    <span className="truncate">{item.docName}</span>
                  </span>
                  <Badge variant="secondary" className="text-[9px] uppercase">
                    {item.docKind || "GUIA"}
                  </Badge>
                </div>
              ) : null}

              <div className="pt-2 border-t border-border/70 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs gap-1.5"
                    onClick={() => openEditModal(item)}
                  >
                    <Pencil className="size-3.5" /> Editar
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 text-xs text-destructive hover:bg-destructive/10 gap-1.5"
                    onClick={() => handleDelete(item.id)}
                  >
                    <Trash2 className="size-3.5" /> Excluir
                  </Button>
                </div>

                <div className="flex items-center gap-1.5">
                  {/* BOTÃO WHATSAPP */}
                  <Button
                    size="sm"
                    className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                    onClick={() => handleSendWhatsApp(item)}
                    title="Enviar dados de pagamento no WhatsApp do cliente"
                  >
                    <MessageCircle className="size-3.5" /> WhatsApp
                  </Button>

                  <Button
                    size="sm"
                    variant={item.status === "pago" ? "secondary" : "default"}
                    className="h-8 text-xs"
                    onClick={() => handleTogglePaid(item)}
                  >
                    {item.status === "pago" ? "Reabrir" : "Marcar Pago"}
                  </Button>
                </div>
              </div>
            </div>
          ))}

          {filtered.length === 0 && (
            <div className="col-span-2 panel p-12 text-center text-xs text-muted-foreground">
              Nenhuma obrigação registrada.
            </div>
          )}
        </div>
      </div>

      {/* MODAL DE EDIÇÃO */}
      <Dialog open={!!editingItem} onOpenChange={(open) => !open && setEditingItem(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Obrigação Financeira</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label>Título</Label>
              <Input value={formTitle} onChange={(e) => setFormTitle(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>Valor (R$)</Label>
                <Input type="number" value={formAmount} onChange={(e) => setFormAmount(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Vencimento</Label>
                <Input type="date" value={formDue} onChange={(e) => setFormDue(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>Competência</Label>
                <Input value={formCompetence} onChange={(e) => setFormCompetence(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Status</Label>
                <Select value={formStatus} onValueChange={(v: any) => setFormStatus(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pendente">Pendente</SelectItem>
                    <SelectItem value="aprovado">Aprovado</SelectItem>
                    <SelectItem value="atrasado">Atrasado</SelectItem>
                    <SelectItem value="pago">Pago</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingItem(null)}>
              Cancelar
            </Button>
            <Button onClick={handleSaveEdit}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL DE CRIAÇÃO */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Nova Obrigação Financeira</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label>Título *</Label>
              <Input
                placeholder="Ex: Fatura BRK ou DAS"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>Valor (R$) *</Label>
                <Input placeholder="R$ 0,00" value={formAmount} onChange={(e) => setFormAmount(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Vencimento *</Label>
                <Input type="date" value={formDue} onChange={(e) => setFormDue(e.target.value)} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => {
                if (!formTitle.trim() || !formAmount) {
                  toast.error("Preencha título e valor.");
                  return;
                }
                const newOb: ObligationItem = {
                  id: `ob-${Date.now()}`,
                  clientId: client.id,
                  title: formTitle.trim(),
                  category: formCategory,
                  competence: "08/2026",
                  due: formDue || new Date().toISOString().slice(0, 10),
                  amount: Number(formAmount.replace(/\D/g, "")) / 100 || 100,
                  status: "pendente",
                  responsible: client.name,
                  visibleToClient: true,
                };
                saveObligations([newOb, ...obligations]);
                toast.success("Obrigação cadastrada!");
                setCreateOpen(false);
              }}
            >
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
