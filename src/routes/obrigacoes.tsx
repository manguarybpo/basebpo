import { useState, useMemo, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DEFAULT_TEMPLATE,
  renderNoticeTemplate,
  type ClientContactPreferences,
  type NoticeHistoryItem,
} from "@/lib/whatsapp";
import { fetchCloudData, saveCloudData, deleteCloudItem } from "@/lib/cloud-storage";
import { fetchFinancialEntries, insertFinancialEntry, updatePropertyExpense } from "@/lib/remote";

/** Extrai {propertyId, expenseId} de um id virtual "prop-ob-<propUUID>-<expUUID>". */
function parsePropObligationId(id: string): { propertyId: string; expenseId: string } | null {
  const prefix = "prop-ob-";
  if (!id.startsWith(prefix)) return null;
  const rest = id.slice(prefix.length);
  if (rest.length !== 73) return null; // uuid(36) + "-" + uuid(36)
  return { propertyId: rest.slice(0, 36), expenseId: rest.slice(37) };
}

export const Route = createFileRoute("/obrigacoes")({
  head: () => ({
    meta: [
      { title: "Obrigações Financeiras — BPO Flow" },
      {
        name: "description",
        content: "Gestão de obrigações, contas de imóveis e rateio compartilhado.",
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
  propertyName?: string | undefined;
  docName?: string | undefined;
  docUrl?: string | undefined;
  code?: string | undefined;
  paidByThirdParty?:
    | {
        isThirdParty: boolean;
        payerName: string;
      }
    | undefined;
  splitExpense?:
    | {
        isSplit: boolean;
        myShare: number;
        otherShare: number;
        otherPayerName: string;
        otherPayerPhone?: string | undefined;
        mySharePaid: boolean;
        otherSharePaid: boolean;
      }
    | undefined;
};

export function ObrigacoesPage() {
  const { client } = useActiveClient();

  const storageKey = `agrobpo:obligations_v3:${client.id}`;
  const historyKey = `agrobpo:notice_history:${client.id}`;
  const prefsKey = `agrobpo:client_prefs:${client.id}`;
  const templateKey = `agrobpo:notice_template:${client.id}`;
  const propsKey = `agrobpo:properties:${client.id}`;
  const deletedKey = `agrobpo:deleted_ids:${client.id}`;

  const [obligations, setObligations] = useState<ObligationItem[]>([]);
  const [properties, setProperties] = useState<any[]>([]);
  const [history, setHistory] = useState<NoticeHistoryItem[]>([]);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);

  useEffect(() => {
    async function loadData() {
      const delIds: string[] = JSON.parse(localStorage.getItem(deletedKey) || "[]");
      setDeletedIds(delIds);

      // Carrega obrigações
      const obs = await fetchCloudData<ObligationItem>(storageKey, client.id, "obligations");
      setObligations(obs.filter((o) => !delIds.includes(o.id)));

      // Carrega imóveis cadastrados
      try {
        const pr = localStorage.getItem(propsKey);
        setProperties(pr ? JSON.parse(pr) : []);
        const h = localStorage.getItem(historyKey);
        setHistory(h ? JSON.parse(h) : []);
      } catch {}
    }
    loadData();
  }, [client.id, storageKey, propsKey, historyKey, deletedKey]);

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

  // 🌟 PUXADA AUTOMÁTICA E CONFIÁVEL DAS CONTAS DOS IMÓVEIS
  const allObligations = useMemo(() => {
    const list: ObligationItem[] = [...obligations.filter((o) => !deletedIds.includes(o.id))];

    properties.forEach((prop) => {
      (prop.expenses || []).forEach((exp: any) => {
        const fakeId = `prop-ob-${prop.id}-${exp.id}`;

        if (!deletedIds.includes(fakeId)) {
          // Se ainda não foi customizada/salva na lista de obrigações, adiciona
          const existsInList = list.some((o) => o.id === fakeId);

          if (!existsInList) {
            const dueDayStr = String(exp.dueDay || 15).padStart(2, "0");
            list.push({
              id: fakeId,
              clientId: client.id,
              title: `${exp.description} (${prop.name})`,
              category: exp.category || "Imóvel / Moradia",
              competence: "08/2026",
              due: `2026-08-${dueDayStr}`,
              amount: exp.amount,
              status: "pendente",
              responsible: client.name,
              visibleToClient: true,
              propertyName: prop.name,
            });
          }
        }
      });
    });

    return list.filter((o) => o.clientId === client.id && !deletedIds.includes(o.id));
  }, [obligations, properties, client.id, client.name, deletedIds]);

  const [activeTab, setActiveTab] = useState<string>("todas");
  const [editingItem, setEditingItem] = useState<ObligationItem | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  // Modal de Liquidação / Pagamento
  const [payTarget, setPayTarget] = useState<ObligationItem | null>(null);
  const [payMode, setPayMode] = useState<"total" | "rateio" | "terceiro">("total");

  // Estados do modo Rateio
  const [myShareVal, setMyShareVal] = useState<string>("800");
  const [otherShareVal, setOtherShareVal] = useState<string>("1000");
  const [otherPayerName, setOtherPayerName] = useState<string>("Ana Paula");
  const [mySharePaid, setMySharePaid] = useState<boolean>(true);
  const [otherSharePaid, setOtherSharePaid] = useState<boolean>(false);

  // Estados do modo Terceiro
  const [thirdPayerName, setThirdPayerName] = useState<string>("Inquilino");

  // Form states de criação / edição
  const [formTitle, setFormTitle] = useState("");
  const [formCategory, setFormCategory] = useState("Moradia & Casa");
  const [formAmount, setFormAmount] = useState("");
  const [formDue, setFormDue] = useState("");
  const [formCompetence, setFormCompetence] = useState("08/2026");
  const [formStatus, setFormStatus] = useState<ObligationItem["status"]>("pendente");
  const [selectedPropId, setSelectedPropId] = useState("");

  const openPayModal = (item: ObligationItem) => {
    setPayTarget(item);
    if (item.splitExpense?.isSplit) {
      setPayMode("rateio");
      setMyShareVal(String(item.splitExpense.myShare));
      setOtherShareVal(String(item.splitExpense.otherShare));
      setOtherPayerName(item.splitExpense.otherPayerName || "Ana Paula");
      setMySharePaid(item.splitExpense.mySharePaid);
      setOtherSharePaid(item.splitExpense.otherSharePaid);
    } else if (item.paidByThirdParty?.isThirdParty) {
      setPayMode("terceiro");
      setThirdPayerName(item.paidByThirdParty.payerName || "Inquilino");
    } else {
      setPayMode("total");
      const half = item.amount / 2;
      setMyShareVal(String(half));
      setOtherShareVal(String(item.amount - half));
      setOtherPayerName("Ana Paula");
      setMySharePaid(true);
      setOtherSharePaid(false);
      setThirdPayerName("Inquilino");
    }
  };

  const handleConfirmLiquidation = async () => {
    if (!payTarget) return;

    let updatedItem: ObligationItem;

    if (payMode === "total") {
      // 1. PAGAMENTO TOTAL COM SALDO DO CLIENTE
      updatedItem = {
        ...payTarget,
        status: "pago",
        splitExpense: undefined,
        paidByThirdParty: undefined,
      };

      try {
        const curEntries = await fetchFinancialEntries(client.id);
        const existsEntry = curEntries.some(
          (e) =>
            e.description === payTarget.title &&
            e.amount === payTarget.amount &&
            e.due === payTarget.due,
        );

        if (!existsEntry) {
          await insertFinancialEntry({
            clientId: client.id,
            type: "pagar",
            description: payTarget.title,
            counterparty: payTarget.responsible || client.name,
            category: payTarget.category || "Moradia & Casa",
            costCenter: payTarget.propertyName || "Geral",
            due: payTarget.due,
            amount: payTarget.amount,
            status: "pago",
            isReconciled: false,
          });
        }
      } catch {
        toast.error("Erro ao gerar o lançamento financeiro correspondente.");
      }

      toast.success(`Conta "${payTarget.title}" quitada com saldo do cliente!`);
    } else if (payMode === "rateio") {
      // 2. PAGAMENTO RATEADO / DIVIDIDO
      const myVal = Number(myShareVal) || payTarget.amount / 2;
      const otherVal = Number(otherShareVal) || payTarget.amount - myVal;
      const fullyPaid = mySharePaid && otherSharePaid;

      updatedItem = {
        ...payTarget,
        status: fullyPaid ? "pago" : "pendente",
        paidByThirdParty: undefined,
        splitExpense: {
          isSplit: true,
          myShare: myVal,
          otherShare: otherVal,
          otherPayerName: otherPayerName.trim() || "Outra Pessoa",
          mySharePaid,
          otherSharePaid,
        },
      };

      // Se esta obrigação veio de uma despesa de imóvel, marca a despesa original
      // como rateada — senão o Calendário Financeiro soma o valor cheio do imóvel
      // em paralelo à parcela própria já lançada como Lançamento.
      const propMatch = parsePropObligationId(payTarget.id);
      if (propMatch) {
        updatePropertyExpense(propMatch.expenseId, { is_split: true }).catch(() => undefined);
      }

      if (mySharePaid) {
        try {
          const curEntries = await fetchFinancialEntries(client.id);
          const desc = `${payTarget.title} (Minha parte)`;
          const existsEntry = curEntries.some((e) => e.description === desc && e.amount === myVal);

          if (!existsEntry) {
            await insertFinancialEntry({
              clientId: client.id,
              type: "pagar",
              description: desc,
              counterparty: otherPayerName || client.name,
              category: payTarget.category || "Moradia & Casa",
              costCenter: payTarget.propertyName || "Geral",
              due: payTarget.due,
              amount: myVal,
              status: "pago",
              isReconciled: false,
            });
          }
        } catch {
          toast.error("Erro ao gerar o lançamento financeiro correspondente.");
        }
      }

      toast.success(`Rateio salvo! Apenas sua parte (${brl(myVal)}) foi debitada do caixa.`);
    } else {
      // 3. PAGO 100% POR TERCEIRO
      updatedItem = {
        ...payTarget,
        status: "pago",
        splitExpense: undefined,
        paidByThirdParty: {
          isThirdParty: true,
          payerName: thirdPayerName.trim() || "Terceiro",
        },
      };

      toast.success(`Conta quitada por Terceiro (${thirdPayerName})! Nenhum débito no caixa.`);
    }

    const exists = obligations.some((o) => o.id === payTarget.id);
    let updatedList: ObligationItem[];
    if (exists) {
      updatedList = obligations.map((o) => (o.id === payTarget.id ? updatedItem : o));
    } else {
      updatedList = [updatedItem, ...obligations];
    }

    saveObligations(updatedList);
    setPayTarget(null);
  };

  const handleReopen = (item: ObligationItem) => {
    const updated = obligations.map((o) =>
      o.id === item.id
        ? {
            ...o,
            status: "pendente" as const,
            splitExpense: undefined,
            paidByThirdParty: undefined,
          }
        : o,
    );
    saveObligations(updated);

    if (item.splitExpense?.isSplit) {
      const propMatch = parsePropObligationId(item.id);
      if (propMatch) {
        updatePropertyExpense(propMatch.expenseId, { is_split: false }).catch(() => undefined);
      }
    }

    toast.info(`Obrigação "${item.title}" reaberta como PENDENTE!`);
  };

  const handleDelete = (id: string) => {
    const newDelList = [...deletedIds, id];
    setDeletedIds(newDelList);
    localStorage.setItem(deletedKey, JSON.stringify(newDelList));

    const updatedObs = obligations.filter((o) => o.id !== id);
    saveObligations(updatedObs);

    if (id.startsWith("prop-ob-")) {
      try {
        const updatedProps = properties.map((p) => ({
          ...p,
          expenses: (p.expenses || []).filter((e: any) => `prop-ob-${p.id}-${e.id}` !== id),
        }));
        setProperties(updatedProps);
        localStorage.setItem(propsKey, JSON.stringify(updatedProps));
      } catch {}
    }

    deleteCloudItem("obligations", id, client.id);
    toast.success("Obrigação excluída permanentemente!");
  };

  const handleOpenWhatsApp = (item: ObligationItem) => {
    const text = `*Olá! Segue o lembrete de pagamento:*\n📄 *Conta:* ${item.title}\n💰 *Valor:* ${brl(item.amount)}\n📅 *Vencimento:* ${dateBR(item.due)}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  };

  const openEditModal = (item: ObligationItem) => {
    setEditingItem(item);
    setFormTitle(item.title);
    setFormCategory(item.category);
    setFormAmount(String(item.amount));
    setFormDue(item.due);
    setFormCompetence(item.competence);
    setFormStatus(item.status);
    const propMatch = properties.find((p) => p.name === item.propertyName);
    setSelectedPropId(propMatch?.id || "");
  };

  const handleSaveEdit = () => {
    if (!editingItem) return;
    const finalAmount =
      Number(formAmount.replace(/\D/g, "")) / 100 || Number(formAmount) || editingItem.amount;
    const propObj = properties.find((p) => p.id === selectedPropId);

    const exists = obligations.some((o) => o.id === editingItem.id);
    let updated: ObligationItem[];

    if (exists) {
      updated = obligations.map((o) =>
        o.id === editingItem.id
          ? {
              ...o,
              title: formTitle.trim(),
              category: formCategory,
              amount: finalAmount,
              due: formDue,
              competence: formCompetence,
              status: formStatus,
              propertyName: propObj?.name || o.propertyName,
            }
          : o,
      );
    } else {
      updated = [
        {
          ...editingItem,
          title: formTitle.trim(),
          category: formCategory,
          amount: finalAmount,
          due: formDue,
          competence: formCompetence,
          status: formStatus,
          propertyName: propObj?.name || editingItem.propertyName,
        },
        ...obligations,
      ];
    }

    saveObligations(updated);
    toast.success("Obrigação atualizada com sucesso!");
    setEditingItem(null);
  };

  const filtered = useMemo(() => {
    if (activeTab === "pendentes") return allObligations.filter((o) => o.status === "pendente");
    if (activeTab === "aprovadas") return allObligations.filter((o) => o.status === "aprovado");
    if (activeTab === "atrasadas") return allObligations.filter((o) => o.status === "atrasado");
    if (activeTab === "pagas") return allObligations.filter((o) => o.status === "pago");
    return allObligations;
  }, [allObligations, activeTab]);

  const totalAberto = allObligations
    .filter((o) => o.status !== "pago")
    .reduce((s, o) => s + o.amount, 0);

  return (
    <AppShell
      title="Obrigações Financeiras"
      subtitle={`Gestão de contas a pagar, imóveis e liquidação · Cliente: ${client.name}`}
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
        {/* ABAS */}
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

        {/* LISTA DE CARDS DE OBRIGAÇÕES */}
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => {
            const isSplit = item.splitExpense?.isSplit;
            const isThird = item.paidByThirdParty?.isThirdParty;

            return (
              <div
                key={item.id}
                className="panel p-5 space-y-4 border border-border hover:border-primary/40 transition-all bg-card"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-sm text-foreground leading-snug">{item.title}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {item.category} · comp. {item.competence} · vence{" "}
                      <strong>{dateBR(item.due)}</strong>
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      {item.propertyName && (
                        <Badge
                          variant="outline"
                          className="text-[10px] border-primary/30 text-primary"
                        >
                          <Building2 className="size-2.5 mr-1" /> {item.propertyName}
                        </Badge>
                      )}
                      {isSplit && (
                        <Badge className="bg-blue-500/15 text-blue-600 border border-blue-500/30 text-[10px] font-bold">
                          👥 Rateio: Você ({brl(item.splitExpense!.myShare)}) ·{" "}
                          {item.splitExpense!.otherPayerName} ({brl(item.splitExpense!.otherShare)})
                        </Badge>
                      )}
                      {isThird && (
                        <Badge className="bg-purple-500/15 text-purple-600 border border-purple-500/30 text-[10px] font-bold">
                          👤 Pago por: {item.paidByThirdParty!.payerName} (Sem débito no caixa)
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
                    {isSplit && (
                      <p className="text-[11px] text-muted-foreground font-semibold">
                        Sua parte:{" "}
                        <strong className="text-emerald-600">
                          {brl(item.splitExpense!.myShare)}
                        </strong>
                      </p>
                    )}
                  </div>
                  <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <Eye className="size-3 text-primary" /> visível ao cliente
                  </span>
                </div>

                <div className="pt-2 border-t border-border flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs gap-1"
                      onClick={() => openEditModal(item)}
                    >
                      <Pencil className="size-3" /> Editar
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 px-2 text-destructive hover:bg-destructive/10"
                      onClick={() => handleDelete(item.id)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs gap-1"
                      onClick={() => handleOpenWhatsApp(item)}
                    >
                      <MessageCircle className="size-3.5" /> WhatsApp
                    </Button>

                    {item.status !== "pago" ? (
                      <Button
                        size="sm"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-8 text-xs gap-1"
                        onClick={() => openPayModal(item)}
                      >
                        <Check className="size-3.5" /> Liquidar / Pagar
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="secondary"
                        className="h-8 text-xs"
                        onClick={() => handleReopen(item)}
                      >
                        Reabrir
                      </Button>
                    )}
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

      {/* MODAL DE LIQUIDAÇÃO DE PAGAMENTO */}
      <Dialog open={!!payTarget} onOpenChange={(open) => !open && setPayTarget(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <CheckCircle2 className="size-5 text-emerald-500" /> Confirmar Pagamento da Conta
            </DialogTitle>
            <DialogDescription>
              Como foi realizado o pagamento de{" "}
              <strong>
                {payTarget?.title} ({payTarget ? brl(payTarget.amount) : ""})
              </strong>
              ?
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-xs">
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setPayMode("total")}
                className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-1.5 ${
                  payMode === "total"
                    ? "border-emerald-500 bg-emerald-500/10 text-emerald-700 font-bold ring-2 ring-emerald-500/30"
                    : "border-border bg-card text-muted-foreground hover:bg-secondary/40"
                }`}
              >
                <Wallet className="size-5 text-emerald-600" />
                <span>1. Paguei Tudo (Normal)</span>
              </button>

              <button
                type="button"
                onClick={() => setPayMode("rateio")}
                className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-1.5 ${
                  payMode === "rateio"
                    ? "border-blue-500 bg-blue-500/10 text-blue-700 font-bold ring-2 ring-blue-500/30"
                    : "border-border bg-card text-muted-foreground hover:bg-secondary/40"
                }`}
              >
                <Split className="size-5 text-blue-600" />
                <span>2. Paguei Dividido (Rateio)</span>
              </button>

              <button
                type="button"
                onClick={() => setPayMode("terceiro")}
                className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-1.5 ${
                  payMode === "terceiro"
                    ? "border-purple-500 bg-purple-500/10 text-purple-700 font-bold ring-2 ring-purple-500/30"
                    : "border-border bg-card text-muted-foreground hover:bg-secondary/40"
                }`}
              >
                <Users className="size-5 text-purple-600" />
                <span>3. Outra Pessoa Pagou</span>
              </button>
            </div>

            {payMode === "total" && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-2 text-muted-foreground leading-relaxed">
                <p className="font-semibold text-foreground">
                  💳 Pagamento Integral com Saldo Próprio:
                </p>
                <p>
                  O valor total de <strong>{payTarget ? brl(payTarget.amount) : ""}</strong> será
                  marcado como <strong>PAGO</strong> e lançado no seu fluxo de caixa para
                  conciliação bancária normal.
                </p>
              </div>
            )}

            {payMode === "rateio" && (
              <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-4 space-y-3">
                <p className="font-semibold text-foreground">👥 Divisão / Rateio da Conta:</p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="font-bold">Sua Parte (A Pagar por Você)</Label>
                    <Input
                      value={myShareVal}
                      onChange={(e) => {
                        setMyShareVal(e.target.value);
                        const val = Number(e.target.value) || 0;
                        if (payTarget)
                          setOtherShareVal(String(Math.max(0, payTarget.amount - val)));
                      }}
                      placeholder="R$ 800,00"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="font-bold">Parte da Outra Pessoa</Label>
                    <Input
                      value={otherShareVal}
                      onChange={(e) => setOtherShareVal(e.target.value)}
                      placeholder="R$ 1.000,00"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label>Nome de quem divide com você</Label>
                  <Input
                    value={otherPayerName}
                    onChange={(e) => setOtherPayerName(e.target.value)}
                    placeholder="Ex: Ana Paula"
                  />
                </div>

                <div className="space-y-2 pt-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={mySharePaid}
                      onChange={(e) => setMySharePaid(e.target.checked)}
                      className="size-4 rounded text-emerald-600"
                    />
                    <span>
                      Minha parte (<strong>{brl(Number(myShareVal) || 0)}</strong>) está PAGA
                      (Debitar apenas este valor do caixa)
                    </span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={otherSharePaid}
                      onChange={(e) => setOtherSharePaid(e.target.checked)}
                      className="size-4 rounded text-emerald-600"
                    />
                    <span>
                      Parte de {otherPayerName} (<strong>{brl(Number(otherShareVal) || 0)}</strong>)
                      já está PAGA
                    </span>
                  </label>
                </div>
              </div>
            )}

            {payMode === "terceiro" && (
              <div className="rounded-xl border border-purple-500/30 bg-purple-500/5 p-4 space-y-3">
                <p className="font-semibold text-foreground">👤 Conta 100% Paga por Terceiro:</p>
                <div className="space-y-1">
                  <Label>Nome de quem realizou o pagamento</Label>
                  <Input
                    value={thirdPayerName}
                    onChange={(e) => setThirdPayerName(e.target.value)}
                    placeholder="Ex: Inquilino, Sócio, Carlos..."
                  />
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  ✅ <strong>Sem saída de caixa:</strong> A conta do imóvel será marcada como
                  quitada, mas o saldo da sua conta bancária <strong>não será deduzido</strong>.
                </p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setPayTarget(null)}>
              Cancelar
            </Button>
            <Button
              onClick={handleConfirmLiquidation}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
            >
              {payMode === "total"
                ? "Confirmar Pagamento Total"
                : payMode === "rateio"
                  ? "Salvar Rateio & Atualizar Caixa"
                  : "Confirmar Quitação por Terceiro"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL DE EDIÇÃO */}
      <Dialog open={!!editingItem} onOpenChange={(open) => !open && setEditingItem(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Obrigação Financeira</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2 text-xs">
            <div className="space-y-1">
              <Label>Título</Label>
              <Input value={formTitle} onChange={(e) => setFormTitle(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>Valor (R$)</Label>
                <Input value={formAmount} onChange={(e) => setFormAmount(e.target.value)} />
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
            <Button onClick={handleSaveEdit}>Salvar Alterações</Button>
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
                <Input
                  placeholder="R$ 1.800,00"
                  value={formAmount}
                  onChange={(e) => setFormAmount(e.target.value)}
                />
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
