import { useState, useMemo, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileCheck2,
  FilePlus,
  History,
  Mail,
  MessageCircle,
  Paperclip,
  Pencil,
  Plus,
  Receipt,
  Search,
  Send,
  Share2,
  SlidersHorizontal,
  Split,
  Trash2,
  UploadCloud,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { useActiveClient } from "@/context/client-context";
import { brl, dateBR } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  DEFAULT_TEMPLATE,
  renderNoticeTemplate,
  type ClientContactPreferences,
  type NoticeHistoryItem,
} from "@/lib/whatsapp";
import { fetchCloudData, saveCloudData } from "@/lib/cloud-storage";

export const Route = createFileRoute("/obrigacoes")({
  head: () => ({
    meta: [
      { title: "Obrigações Financeiras & Rateio — BPO Flow" },
      {
        name: "description",
        content: "Gestão de obrigações, rateio de contas de casa e sincronização em nuvem.",
      },
    ],
  }),
  component: ObrigacoesPage,
});

export type ObligationItem = {
  id: string;
  clientId: string;
  title: string;
  category: string;
  competence: string;
  due: string;
  amount: number;
  status: "pendente" | "aprovado" | "pago" | "atrasado";
  responsible: string;
  visibleToClient: boolean;
  propertyName?: string;
  docName?: string;
  docUrl?: string;
  code?: string;
  paidByThirdParty?: {
    isThirdParty: boolean;
    payerName: string;
  };
  splitExpense?: {
    isSplit: boolean;
    myShare: number;
    otherShare: number;
    otherPayerName: string;
    otherPayerPhone?: string;
    mySharePaid: boolean;
    otherSharePaid: boolean;
  };
};

export function ObrigacoesPage() {
  const { client } = useActiveClient();

  const storageKey = `agrobpo:obligations_v3:${client.id}`;
  const historyKey = `agrobpo:notice_history:${client.id}`;
  const prefsKey = `agrobpo:client_prefs:${client.id}`;
  const templateKey = `agrobpo:notice_template:${client.id}`;
  const propsKey = `agrobpo:properties:${client.id}`;
  const entriesKey = `agrobpo:entries:${client.id}`;

  const [obligations, setObligations] = useState<ObligationItem[]>([]);
  const [properties, setProperties] = useState<any[]>([]);
  const [history, setHistory] = useState<NoticeHistoryItem[]>([]);

  // CARREGA DA NUVEM / LOCALSTORAGE
  useEffect(() => {
    async function loadData() {
      const obs = await fetchCloudData<ObligationItem>(storageKey, client.id, "obligations");
      setObligations(obs);
      try {
        const pr = localStorage.getItem(propsKey);
        setProperties(pr ? JSON.parse(pr) : []);
        const h = localStorage.getItem(historyKey);
        setHistory(h ? JSON.parse(h) : []);
      } catch {}
    }
    loadData();
  }, [client.id, storageKey, propsKey, historyKey]);

  const saveObligations = (updated: ObligationItem[]) => {
    setObligations(updated);
    saveCloudData(storageKey, client.id, updated, "obligations");
  };

  const saveHistory = (updated: NoticeHistoryItem[]) => {
    setHistory(updated);
    try {
      localStorage.setItem(historyKey, JSON.stringify(updated));
    } catch {}
  };

  // UNIFICAÇÃO DAS CONTAS DE IMÓVEIS COM PRECEDÊNCIA CORRETA
  const allObligations = useMemo(() => {
    const list: ObligationItem[] = [...obligations];

    properties.forEach((prop) => {
      (prop.expenses || []).forEach((exp: any) => {
        const fakeId = `prop-ob-${prop.id}-${exp.id}`;
        const alreadyExists = list.some(
          (o) =>
            o.id === fakeId ||
            (o.title.includes(exp.description) && o.amount === exp.amount && o.propertyName === prop.name),
        );
        if (!alreadyExists) {
          list.push({
            id: fakeId,
            clientId: client.id,
            title: `${exp.description} (${prop.name})`,
            category: exp.category || "Imóvel / Casa",
            competence: "08/2026",
            due: `2026-08-${String(exp.dueDay || 15).padStart(2, "0")}`,
            amount: exp.amount,
            status: "pendente",
            responsible: client.name,
            visibleToClient: true,
            propertyName: prop.name,
          });
        }
      });
    });

    return list.filter((o) => o.clientId === client.id);
  }, [obligations, properties, client.id, client.name]);

  const [activeTab, setActiveTab] = useState<string>("todas");
  const [editingItem, setEditingItem] = useState<ObligationItem | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  // Modal de Rateio / Pagamento de Conta Compartilhada
  const [rateioTarget, setRateioTarget] = useState<ObligationItem | null>(null);
  const [isSplitEnabled, setIsSplitEnabled] = useState(true);
  const [myShareVal, setMyShareVal] = useState<string>("800");
  const [otherShareVal, setOtherShareVal] = useState<string>("1000");
  const [otherPayer, setOtherPayer] = useState<string>("Ana Paula");
  const [otherPhone, setOtherPhone] = useState<string>("63999999999");
  const [myPaidState, setMyPaidState] = useState(true);
  const [otherPaidState, setOtherPaidState] = useState(false);

  // Form states de criação
  const [formTitle, setFormTitle] = useState("");
  const [formCategory, setFormCategory] = useState("Moradia & Casa");
  const [formAmount, setFormAmount] = useState("");
  const [formDue, setFormDue] = useState("");

  const openRateioModal = (item: ObligationItem) => {
    setRateioTarget(item);
    const existingSplit = item.splitExpense;
    if (existingSplit && existingSplit.isSplit) {
      setIsSplitEnabled(true);
      setMyShareVal(String(existingSplit.myShare));
      setOtherShareVal(String(existingSplit.otherShare));
      setOtherPayer(existingSplit.otherPayerName || "Ana Paula");
      setOtherPhone(existingSplit.otherPayerPhone || "");
      setMyPaidState(existingSplit.mySharePaid);
      setOtherPaidState(existingSplit.otherSharePaid);
    } else {
      setIsSplitEnabled(true);
      const half = item.amount / 2;
      setMyShareVal(String(half));
      setOtherShareVal(String(item.amount - half));
      setOtherPayer("Ana Paula");
      setOtherPhone("");
      setMyPaidState(true);
      setOtherPaidState(false);
    }
  };

  // CONFIRMAÇÃO DO RATEIO: DEBITA APENAS A SUA PARTE NO CAIXA
  const handleSaveRateio = () => {
    if (!rateioTarget) return;

    const myShareNum = Number(myShareVal.replace(/\D/g, "")) / 100 || Number(myShareVal) || rateioTarget.amount / 2;
    const otherShareNum =
      Number(otherShareVal.replace(/\D/g, "")) / 100 || Number(otherShareVal) || rateioTarget.amount - myShareNum;

    const isFullyPaid = myPaidState && otherPaidState;
    const isPartialPaid = myPaidState || otherPaidState;

    const updatedItemData: ObligationItem = {
      ...rateioTarget,
      status: isFullyPaid ? "pago" : "pendente",
      splitExpense: isSplitEnabled
        ? {
            isSplit: true,
            myShare: myShareNum,
            otherShare: otherShareNum,
            otherPayerName: otherPayer.trim() || "Outra Pessoa",
            otherPayerPhone: otherPhone.trim(),
            mySharePaid: myPaidState,
            otherSharePaid: otherPaidState,
          }
        : undefined,
    };

    const exists = obligations.some((o) => o.id === rateioTarget.id);
    let updated: ObligationItem[];
    if (exists) {
      updated = obligations.map((o) => (o.id === rateioTarget.id ? updatedItemData : o));
    } else {
      updated = [updatedItemData, ...obligations];
    }

    saveObligations(updated);

    // SE A SUA PARTE FOI PAGA: Gera o lançamento no caixa de APENAS a sua parte (ex: R$ 800)
    if (myPaidState) {
      try {
        const entriesRaw = localStorage.getItem(entriesKey);
        const curEntries = entriesRaw ? JSON.parse(entriesRaw) : [];
        const entryId = `entry-rateio-my-${rateioTarget.id}`;
        const alreadyHasEntry = curEntries.some((e: any) => e.id === entryId);

        if (!alreadyHasEntry) {
          const newEntry = {
            id: entryId,
            clientId: client.id,
            type: "pagar",
            description: `${rateioTarget.title} (Minha parte do rateio)`,
            counterparty: otherPayer || client.name,
            category: rateioTarget.category || "Moradia & Casa",
            costCenter: rateioTarget.propertyName || "Casa",
            due: rateioTarget.due,
            amount: myShareNum, // DEBITA SOMENTE A SUA PARTE!
            status: "pago",
            isReconciled: false,
          };
          localStorage.setItem(entriesKey, JSON.stringify([newEntry, ...curEntries]));
        }
      } catch {}
    }

    toast.success(`Rateio salvo! Seu fluxo de caixa debitará apenas a sua parte (${brl(myShareNum)}).`);
    setRateioTarget(null);
  };

  // DISPARA WHATSAPP COBRANDO A PARTE DA OUTRA PESSOA
  const handleSendWhatsAppToOtherPayer = (item: ObligationItem) => {
    const split = item.splitExpense;
    if (!split) return;

    const msg =
      `*Olá, ${split.otherPayerName}! Tudo bem?*\n\n` +
      `Seguem os dados para pagamento da sua parte da conta de casa:\n` +
      `📄 *Conta:* ${item.title}\n` +
      `💰 *Valor da sua parte:* ${brl(split.otherShare)}\n` +
      `📅 *Vencimento:* ${dateBR(item.due)}\n\n` +
      `_Por favor, realize o pagamento e me envie o comprovante por aqui._`;

    const cleanPhone = split.otherPayerPhone?.replace(/\D/g, "");
    const fullPhone = cleanPhone?.startsWith("55") ? cleanPhone : cleanPhone ? `55${cleanPhone}` : "";
    const url = fullPhone
      ? `https://wa.me/${fullPhone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;

    window.open(url, "_blank");
    toast.success(`Mensagem pronta para enviar para ${split.otherPayerName}!`);
  };

  const handleDelete = (id: string) => {
    const updated = obligations.filter((o) => o.id !== id);
    saveObligations(updated);
    toast.success("Obrigação excluída!");
  };

  const filtered = useMemo(() => {
    if (activeTab === "pendentes") return allObligations.filter((o) => o.status === "pendente");
    if (activeTab === "aprovadas") return allObligations.filter((o) => o.status === "aprovado");
    if (activeTab === "atrasadas") return allObligations.filter((o) => o.status === "atrasado");
    if (activeTab === "pagas") return allObligations.filter((o) => o.status === "pago");
    return allObligations;
  }, [allObligations, activeTab]);

  const totalAberto = allObligations.filter((o) => o.status !== "pago").reduce((s, o) => s + o.amount, 0);

  return (
    <AppShell
      title="Obrigações Financeiras"
      subtitle={`Gestão de contas, rateio compartilhado e nuvem · Cliente: ${client.name}`}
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
        {/* ABAS DE STATUS */}
        <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
          {[
            { id: "todas", label: "Todas" },
            { id: "pendentes", label: "Pendentes" },
            { id: "aprovadas", label: "Aprovadas" },
            { id: "atrasadas", label: "Atrasadas" },
            { id: "pagas", label: "Pagas" },
          ].map((t) => (
            <Button
              key={t.id}
              size="sm"
              variant={activeTab === t.id ? "default" : "outline"}
              onClick={() => setActiveTab(t.id)}
              className={activeTab === t.id ? "bg-emerald-600 hover:bg-emerald-700 text-white" : ""}
            >
              {t.label} (
              {
                allObligations.filter((o) =>
                  t.id === "todas"
                    ? true
                    : o.status === t.id.slice(0, -1) ||
                      (t.id === "pagas" && o.status === "pago") ||
                      (t.id === "pendentes" && o.status === "pendente"),
                ).length
              }
              )
            </Button>
          ))}
        </div>

        {/* LISTA DE OBRIGAÇÕES COM CARDS DE RATEIO */}
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => {
            const split = item.splitExpense;

            return (
              <div
                key={item.id}
                className="panel p-5 space-y-4 border border-border hover:border-primary/40 transition-all bg-card"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-sm text-foreground leading-snug">{item.title}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {item.category} · comp. {item.competence} · vence <strong>{dateBR(item.due)}</strong>
                    </p>

                    {/* BADGES DE IMÓVEL E RATEIO */}
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      {item.propertyName && (
                        <Badge variant="outline" className="text-[10px] border-primary/30 text-primary">
                          <Building2 className="size-2.5 mr-1" /> {item.propertyName}
                        </Badge>
                      )}
                      {split && split.isSplit && (
                        <Badge className="bg-blue-500/15 text-blue-600 border border-blue-500/30 text-[10px] font-bold gap-1">
                          <Split className="size-3" /> Rateio: Você ({brl(split.myShare)}) · {split.otherPayerName} (
                          {brl(split.otherShare)})
                        </Badge>
                      )}
                    </div>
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
                  <div>
                    <p className="text-xl font-bold num text-foreground">{brl(item.amount)}</p>
                    {split && split.isSplit && (
                      <p className="text-[11px] text-muted-foreground font-semibold">
                        Sua parte: <strong className="text-emerald-600">{brl(split.myShare)}</strong>{" "}
                        {split.mySharePaid ? "(Paga)" : "(Pendente)"}
                      </p>
                    )}
                  </div>
                  <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <Eye className="size-3 text-primary" /> visível ao cliente
                  </span>
                </div>

                <div className="pt-2 border-t border-border flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {/* BOTÃO DE RATEIO */}
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs gap-1 border-blue-500/30 text-blue-600 hover:bg-blue-50"
                      onClick={() => openRateioModal(item)}
                      title="Configurar divisão/rateio desta conta com outra pessoa"
                    >
                      <Split className="size-3.5" /> Ratear Conta
                    </Button>

                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 text-xs text-destructive hover:bg-destructive/10"
                      onClick={() => handleDelete(item.id)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* SE A OUTRA PESSOA DO RATEIO NÃO PAGOU: BOTÃO COBRAR PARTE DELA NO WHATSAPP */}
                    {split && split.isSplit && !split.otherSharePaid && (
                      <Button
                        size="sm"
                        className="bg-purple-600 hover:bg-purple-700 text-white font-bold h-8 text-xs gap-1"
                        onClick={() => handleSendWhatsAppToOtherPayer(item)}
                        title={`Cobrar ${brl(split.otherShare)} de ${split.otherPayerName} no WhatsApp`}
                      >
                        <MessageCircle className="size-3.5" /> Cobrar {split.otherPayerName}
                      </Button>
                    )}

                    <Button
                      size="sm"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-8 text-xs"
                      onClick={() => openRateioModal(item)}
                    >
                      {item.status === "pago" ? "Gerenciar Pagamento" : "Liquidar / Ratear"}
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}

          {filtered.length === 0 && (
            <div className="col-span-2 panel p-12 text-center text-xs text-muted-foreground">
              Nenhuma obrigação registrada para {client.name}.
            </div>
          )}
        </div>
      </div>

      {/* 🌟 MODAL INTELIGENTE DE RATEIO & LIQUIDAÇÃO COMPARTILHADA */}
      <Dialog open={!!rateioTarget} onOpenChange={(open) => !open && setRateioTarget(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Split className="size-5 text-primary" /> Rateio & Liquidação de Conta
            </DialogTitle>
            <DialogDescription>
              Configure a divisão de{" "}
              <strong>
                {rateioTarget?.title} ({rateioTarget ? brl(rateioTarget.amount) : ""})
              </strong>
              .
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-xs">
            {/* VALORES DO RATEIO */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="font-bold text-foreground">Sua Parte (A Pagar por Você) *</Label>
                <Input
                  value={myShareVal}
                  onChange={(e) => {
                    setMyShareVal(e.target.value);
                    const val = Number(e.target.value) || 0;
                    if (rateioTarget) setOtherShareVal(String(Math.max(0, rateioTarget.amount - val)));
                  }}
                  placeholder="R$ 800,00"
                />
              </div>

              <div className="space-y-1">
                <Label className="font-bold text-foreground">Parte da Outra Pessoa *</Label>
                <Input
                  value={otherShareVal}
                  onChange={(e) => setOtherShareVal(e.target.value)}
                  placeholder="R$ 1.000,00"
                />
              </div>
            </div>

            {/* QUEM É A OUTRA PESSOA */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Nome de quem divide com você</Label>
                <Input value={otherPayer} onChange={(e) => setOtherPayer(e.target.value)} placeholder="Ex: Ana Paula" />
              </div>

              <div className="space-y-1">
                <Label>WhatsApp da outra pessoa (opcional)</Label>
                <Input value={otherPhone} onChange={(e) => setOtherPhone(e.target.value)} placeholder="63999999999" />
              </div>
            </div>

            {/* STATUS DE LIQUIDAÇÃO DE CADA PARTE */}
            <div className="rounded-xl border border-border bg-secondary/30 p-3.5 space-y-2.5">
              <span className="font-bold text-foreground block">Status do Pagamento de Cada Parte:</span>

              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={myPaidState}
                  onChange={(e) => setMyPaidState(e.target.checked)}
                  className="size-4 rounded text-emerald-600"
                />
                <span>
                  Minha parte (<strong>{brl(Number(myShareVal) || 0)}</strong>) está PAGA (Debitar apenas este valor do
                  meu caixa)
                </span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={otherPaidState}
                  onChange={(e) => setOtherPaidState(e.target.checked)}
                  className="size-4 rounded text-emerald-600"
                />
                <span>
                  A parte de {otherPayer} (<strong>{brl(Number(otherShareVal) || 0)}</strong>) já está PAGA
                </span>
              </label>
            </div>

            <div className="rounded-lg border border-border bg-primary/5 p-3 text-muted-foreground leading-relaxed">
              💡 <strong>Proteção do seu Caixa:</strong> O seu fluxo de caixa debitará{" "}
              <strong>apenas {brl(Number(myShareVal) || 0)}</strong>, e a fatura no imóvel constará como dividida e
              controlada.
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setRateioTarget(null)}>
              Cancelar
            </Button>
            <Button onClick={handleSaveRateio} className="bg-primary text-primary-foreground font-bold">
              Salvar Rateio & Atualizar Caixa
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL NOVA OBRIGAÇÃO */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Nova Obrigação Financeira</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2 text-xs">
            <div className="space-y-1">
              <Label>Título *</Label>
              <Input
                placeholder="Ex: Aluguel da Casa ou Energia"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>Valor Total (R$) *</Label>
                <Input placeholder="R$ 1.800,00" value={formAmount} onChange={(e) => setFormAmount(e.target.value)} />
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
                  amount: Number(formAmount.replace(/\D/g, "")) / 100 || Number(formAmount) || 100,
                  status: "pendente",
                  responsible: client.name,
                  visibleToClient: true,
                };
                saveObligations([newOb, ...obligations]);
                toast.success("Obrigação criada com sucesso!");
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
