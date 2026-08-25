import { useState, useMemo, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Barcode,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  MessageCircle,
  Paperclip,
  Pencil,
  Plus,
  Search,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { useActiveClient } from "@/context/client-context";
import { useAuth } from "@/context/auth-context";
import { brl, dateBR } from "@/lib/format";
import {
  deleteBoleto,
  fetchBoletos,
  fetchFinancialEntries,
  fetchProperties,
  insertBoleto,
  insertFinancialEntry,
  updateBoleto,
} from "@/lib/remote";
import type { Property } from "@/routes/imoveis";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { openWhatsApp } from "@/lib/whatsapp";

export const Route = createFileRoute("/boletos")({
  head: () => ({
    meta: [
      { title: "Boletos a Pagar — BPO Flow" },
      {
        name: "description",
        content: "Gestão de boletos, linha digitável e pagamentos isolados por cliente.",
      },
    ],
  }),
  component: BoletosPage,
});

export type BoletoItem = {
  id: string;
  clientId: string;
  bank: string;
  payee: string;
  digitable: string;
  due: string;
  amount: number;
  status: "a_pagar" | "pago" | "vencido";
  file?: string | undefined;
  propertyName?: string | undefined;
};

const statusStyle: Record<string, string> = {
  a_pagar: "border-amber-500/30 bg-amber-500/10 text-amber-600",
  pago: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600",
  vencido: "border-destructive/30 bg-destructive/10 text-destructive",
};

const statusLabel: Record<string, string> = {
  a_pagar: "A pagar",
  pago: "Pago",
  vencido: "Vencido",
};

export function BoletosPage() {
  const { client } = useActiveClient();
  const { user: authUser } = useAuth();

  const [boletosList, setBoletosList] = useState<BoletoItem[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);

  useEffect(() => {
    if (!authUser) {
      setBoletosList([]);
      setProperties([]);
      return;
    }
    let active = true;
    void Promise.all([fetchBoletos(client.id), fetchProperties(client.id)])
      .then(([boletos, props]) => {
        if (!active) return;
        setBoletosList(boletos);
        setProperties(props);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [authUser?.id, client.id]);

  const [tab, setTab] = useState("todos");
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [editingBoleto, setEditingBoleto] = useState<BoletoItem | null>(null);

  // Form states
  const [payee, setPayee] = useState("");
  const [bank, setBank] = useState("Banco Inter");
  const [digitable, setDigitable] = useState("");
  const [due, setDue] = useState("");
  const [amount, setAmount] = useState("");
  const [status, setStatus] = useState<BoletoItem["status"]>("a_pagar");
  const [selectedPropId, setSelectedPropId] = useState("");

  // UNIFICA OS BOLETOS CADASTRADOS COM AS CONTAS DE IMÓVEIS PRESERVANDO STATUS PAGO
  const allBoletos = useMemo(() => {
    const list: BoletoItem[] = [...boletosList];

    properties.forEach((prop) => {
      (prop.expenses || []).forEach((exp: any) => {
        const fakeId = `prop-bol-${prop.id}-${exp.id}`;
        const alreadyExists = list.some(
          (b) => b.id === fakeId || (b.payee.includes(exp.description) && b.amount === exp.amount),
        );
        if (!alreadyExists) {
          list.push({
            id: fakeId,
            clientId: client.id,
            bank: "Boleto Imobiliário",
            payee: `${exp.description} (${prop.name})`,
            digitable: "34191.79001 01043.510047 91020.150008 5 982100000" + Math.floor(exp.amount),
            due: `2026-08-${String(exp.dueDay || 15).padStart(2, "0")}`,
            amount: exp.amount,
            status: "a_pagar",
            propertyName: prop.name,
            file: `${exp.description.toLowerCase().replace(/\s/g, "_")}.pdf`,
          });
        }
      });
    });

    return list.filter((b) => b.clientId === client.id);
  }, [boletosList, properties, client.id]);

  const filtered = useMemo(() => {
    return allBoletos.filter((b) => {
      const matchSearch =
        b.payee.toLowerCase().includes(search.toLowerCase()) || b.digitable.includes(search);
      if (!matchSearch) return false;
      if (tab === "a_pagar") return b.status === "a_pagar";
      if (tab === "pago") return b.status === "pago";
      if (tab === "vencido") return b.status === "vencido";
      return true;
    });
  }, [allBoletos, tab, search]);

  const totalAberto = filtered.filter((b) => b.status !== "pago").reduce((s, b) => s + b.amount, 0);

  // 🌟 MARCAR PAGO COM PERSISTÊNCIA REAL — e gera o Lançamento correspondente
  const handleTogglePaid = async (b: BoletoItem) => {
    const nextStatus: BoletoItem["status"] = b.status === "pago" ? "a_pagar" : "pago";
    const exists = boletosList.some((item) => item.id === b.id);

    setBoletosList((prev) =>
      exists
        ? prev.map((item) => (item.id === b.id ? { ...item, status: nextStatus } : item))
        : [{ ...b, status: nextStatus }, ...prev],
    );

    try {
      if (exists) {
        await updateBoleto(b.id, { status: nextStatus });
      } else {
        // Boleto virtual (derivado de despesa de imóvel) tocado pela 1ª vez — materializa de verdade.
        const saved = await insertBoleto({ ...b, status: nextStatus });
        setBoletosList((prev) => [saved, ...prev.filter((item) => item.id !== b.id)]);
      }

      if (nextStatus === "pago") {
        const curEntries = await fetchFinancialEntries(client.id);
        const alreadyExists = curEntries.some(
          (e) => e.description === b.payee && e.amount === b.amount && e.due === b.due,
        );
        if (!alreadyExists) {
          await insertFinancialEntry({
            clientId: client.id,
            type: "pagar",
            description: b.payee,
            counterparty: b.payee,
            category: "Boleto",
            costCenter: b.propertyName || "Geral",
            due: b.due,
            amount: b.amount,
            status: "pago",
            isReconciled: false,
          });
        }
      }
      toast.success(
        nextStatus === "pago"
          ? `Boleto "${b.payee}" marcado como PAGO!`
          : `Boleto reaberto como A PAGAR!`,
      );
    } catch {
      toast.error("Erro ao atualizar boleto.");
    }
  };

  const handleSaveBoleto = async () => {
    if (!payee.trim() || !amount) {
      toast.error("Preencha o favorecido e o valor.");
      return;
    }

    const finalAmount = Number(amount.replace(/\D/g, "")) / 100 || Number(amount) || 100;
    const propObj = properties.find((p) => p.id === selectedPropId);

    if (editingBoleto) {
      const exists = boletosList.some((item) => item.id === editingBoleto.id);
      const patch = {
        payee: payee.trim(),
        bank,
        digitable: digitable.trim() || editingBoleto.digitable,
        due,
        amount: finalAmount,
        status,
        property_name: propObj?.name || editingBoleto.propertyName || null,
      };

      try {
        if (exists) {
          setBoletosList((prev) =>
            prev.map((b) =>
              b.id === editingBoleto.id
                ? { ...b, ...patch, propertyName: patch.property_name ?? undefined }
                : b,
            ),
          );
          await updateBoleto(editingBoleto.id, patch);
        } else {
          // Editando um boleto virtual (derivado de imóvel) pela 1ª vez — materializa de verdade.
          const saved = await insertBoleto({
            ...editingBoleto,
            ...patch,
            propertyName: patch.property_name ?? undefined,
          });
          setBoletosList((prev) => [saved, ...prev.filter((b) => b.id !== editingBoleto.id)]);
        }
        toast.success("Boleto atualizado com sucesso!");
      } catch {
        toast.error("Erro ao atualizar boleto.");
      }
      setEditingBoleto(null);
    } else {
      try {
        const newBoleto = await insertBoleto({
          clientId: client.id,
          bank,
          payee: payee.trim(),
          digitable: digitable.trim() || "00190.00009 01234.567890 12345.678901 1 98210000015000",
          due: due || new Date().toISOString().slice(0, 10),
          amount: finalAmount,
          status: "a_pagar",
          propertyName: propObj?.name,
          file: "boleto_anexado.pdf",
        });
        setBoletosList((prev) => [newBoleto, ...prev]);
        toast.success("Boleto cadastrado com sucesso!");
      } catch {
        toast.error("Erro ao cadastrar boleto.");
      }
      setCreateOpen(false);
    }

    setPayee("");
    setAmount("");
    setDigitable("");
    setSelectedPropId("");
  };

  const openEditModal = (b: BoletoItem) => {
    setEditingBoleto(b);
    setPayee(b.payee);
    setBank(b.bank);
    setDigitable(b.digitable);
    setDue(b.due);
    setAmount(String(b.amount));
    setStatus(b.status);
    const propMatch = properties.find((p) => p.name === b.propertyName);
    setSelectedPropId(propMatch?.id || "");
  };

  const handleDeleteBoleto = (id: string) => {
    setBoletosList((prev) => prev.filter((b) => b.id !== id));
    if (!id.startsWith("prop-bol-")) {
      deleteBoleto(id).catch(() => toast.error("Erro ao excluir boleto."));
    }
    toast.success("Boleto excluído com sucesso!");
  };

  return (
    <AppShell
      title="Boletos a Pagar"
      subtitle={`Fila de pagamentos com linha digitável · Cliente: ${client.name}`}
      actions={
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="gap-1 border-primary/40 text-primary py-1 px-3">
            <Barcode className="size-3" /> {brl(totalAberto)} em aberto
          </Badge>
          <Button
            size="sm"
            onClick={() => {
              setPayee("");
              setAmount("");
              setDue(new Date().toISOString().slice(0, 10));
              setCreateOpen(true);
            }}
          >
            <Plus className="size-4" /> Cadastrar Boleto
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* BARRA DE FILTROS E BUSCA */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              <TabsTrigger value="todos">Todos ({allBoletos.length})</TabsTrigger>
              <TabsTrigger value="a_pagar">
                A pagar ({allBoletos.filter((b) => b.status === "a_pagar").length})
              </TabsTrigger>
              <TabsTrigger value="vencido">
                Vencidos ({allBoletos.filter((b) => b.status === "vencido").length})
              </TabsTrigger>
              <TabsTrigger value="pago">
                Pagos ({allBoletos.filter((b) => b.status === "pago").length})
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="relative min-w-[14rem]">
            <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar por favorecido ou código..."
              className="h-9 pl-8 text-xs"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* LISTA DE BOLETOS */}
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((b) => (
            <article
              key={b.id}
              className="panel p-5 space-y-3 border border-border bg-card hover:border-primary/40 transition-all"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-sm text-foreground">{b.payee}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {b.bank} · vence <strong>{dateBR(b.due)}</strong>
                  </p>
                  {b.propertyName && (
                    <Badge
                      variant="outline"
                      className="text-[10px] mt-1 border-primary/30 text-primary"
                    >
                      <Building2 className="size-2.5 mr-1" /> {b.propertyName}
                    </Badge>
                  )}
                </div>
                <Badge
                  variant="outline"
                  className={`text-[10px] uppercase font-bold px-2 py-0.5 ${statusStyle[b.status]}`}
                >
                  {statusLabel[b.status]}
                </Badge>
              </div>

              <p className="num text-2xl font-bold text-foreground">{brl(b.amount)}</p>

              <div className="rounded-md bg-secondary/50 p-2.5 text-xs font-mono break-all flex items-center justify-between gap-2">
                <span className="truncate">{b.digitable}</span>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 px-2 text-xs shrink-0"
                  onClick={() => {
                    navigator.clipboard?.writeText(b.digitable.replace(/\D/g, ""));
                    toast.success("Código de barras copiado!");
                  }}
                >
                  <Copy className="size-3 mr-1" /> Copiar
                </Button>
              </div>

              <div className="pt-2 border-t border-border flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs gap-1"
                    onClick={() => openEditModal(b)}
                  >
                    <Pencil className="size-3" /> Editar
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 text-xs text-destructive hover:bg-destructive/10"
                    onClick={() => handleDeleteBoleto(b.id)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                    onClick={() => {
                      openWhatsApp({
                        clientName: client.name,
                        title: `Boleto: ${b.payee}`,
                        amount: b.amount,
                        due: b.due,
                        propertyName: b.propertyName,
                        code: b.digitable,
                      });
                      toast.success("WhatsApp aberto!");
                    }}
                  >
                    <MessageCircle className="size-3.5" /> WhatsApp
                  </Button>

                  <Button
                    size="sm"
                    variant={b.status === "pago" ? "secondary" : "default"}
                    className={`h-8 text-xs font-bold ${b.status === "pago" ? "bg-secondary" : "bg-emerald-600 hover:bg-emerald-700 text-white"}`}
                    onClick={() => handleTogglePaid(b)}
                  >
                    {b.status === "pago" ? "Reabrir" : "Marcar Pago"}
                  </Button>
                </div>
              </div>
            </article>
          ))}

          {filtered.length === 0 && (
            <div className="col-span-2 panel p-12 text-center text-xs text-muted-foreground">
              Nenhum boleto encontrado para {client.name}.
            </div>
          )}
        </div>
      </div>

      {/* MODAL DE EDIÇÃO */}
      <Dialog
        open={createOpen || !!editingBoleto}
        onOpenChange={(open) => {
          if (!open) {
            setCreateOpen(false);
            setEditingBoleto(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingBoleto ? "Editar Boleto" : "Cadastrar Novo Boleto"}</DialogTitle>
            <DialogDescription>Preencha os dados do título para {client.name}.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2 text-xs">
            <div className="space-y-1">
              <Label>Favorecido / Emissor *</Label>
              <Input
                placeholder="Ex: Energisa, Condomínio, Fornecedor..."
                value={payee}
                onChange={(e) => setPayee(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>Banco Emissor</Label>
                <Input
                  placeholder="Ex: Banco Inter, Itaú, BB"
                  value={bank}
                  onChange={(e) => setBank(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Vincular a Imóvel (Opcional)</Label>
                <Select value={selectedPropId} onValueChange={setSelectedPropId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Nenhum (Geral)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Nenhum (Geral)</SelectItem>
                    {properties.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>Valor (R$) *</Label>
                <Input
                  placeholder="R$ 0,00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Vencimento *</Label>
                <Input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
              </div>
            </div>

            <div className="space-y-1">
              <Label>Linha Digitável / Código de Barras</Label>
              <Input
                placeholder="00190.00009 01234.567890..."
                value={digitable}
                onChange={(e) => setDigitable(e.target.value)}
              />
            </div>

            {editingBoleto && (
              <div className="space-y-1">
                <Label>Status do Pagamento</Label>
                <Select value={status} onValueChange={(v: any) => setStatus(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="a_pagar">A pagar</SelectItem>
                    <SelectItem value="pago">Pago</SelectItem>
                    <SelectItem value="vencido">Vencido</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setCreateOpen(false);
                setEditingBoleto(null);
              }}
            >
              Cancelar
            </Button>
            <Button onClick={handleSaveBoleto}>Salvar Boleto</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
