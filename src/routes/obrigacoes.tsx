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
  SlidersHorizontal,
  Trash2,
  UploadCloud,
  UserCheck,
  UserX,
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

export const Route = createFileRoute("/obrigacoes")({
  head: () => ({
    meta: [
      { title: "Obrigações & Central de Avisos — BPO Flow" },
      {
        name: "description",
        content: "Gestão de obrigações, contas de imóveis e pagamentos por terceiros.",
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
    needsReimbursement: boolean;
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

  const [obligations, setObligations] = useState<ObligationItem[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [properties, setProperties] = useState<any[]>([]);

  const [history, setHistory] = useState<NoticeHistoryItem[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(historyKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [prefs, setPrefs] = useState<ClientContactPreferences>(() => {
    if (typeof window === "undefined") {
      return {
        clientId: client.id,
        primaryChannel: "whatsapp",
        phone: "63999999999",
        email: "financeiro@cliente.com.br",
        optOutWhatsApp: false,
        optOutEmail: false,
      };
    }
    try {
      const saved = localStorage.getItem(prefsKey);
      return saved
        ? JSON.parse(saved)
        : {
            clientId: client.id,
            primaryChannel: "whatsapp",
            phone: "63999999999",
            email: "financeiro@cliente.com.br",
            optOutWhatsApp: false,
            optOutEmail: false,
          };
    } catch {
      return {
        clientId: client.id,
        primaryChannel: "whatsapp",
        phone: "",
        email: "",
        optOutWhatsApp: false,
        optOutEmail: false,
      };
    }
  });

  const [customTemplate, setCustomTemplate] = useState<string>(() => {
    if (typeof window === "undefined") return DEFAULT_TEMPLATE;
    try {
      return localStorage.getItem(templateKey) || DEFAULT_TEMPLATE;
    } catch {
      return DEFAULT_TEMPLATE;
    }
  });

  useEffect(() => {
    try {
      const o = localStorage.getItem(storageKey);
      setObligations(o ? JSON.parse(o) : []);
      const h = localStorage.getItem(historyKey);
      setHistory(h ? JSON.parse(h) : []);
      const p = localStorage.getItem(prefsKey);
      if (p) setPrefs(JSON.parse(p));
      const t = localStorage.getItem(templateKey);
      if (t) setCustomTemplate(t);
      const pr = localStorage.getItem(propsKey);
      setProperties(pr ? JSON.parse(pr) : []);
    } catch {}
  }, [client.id, storageKey, historyKey, prefsKey, templateKey, propsKey]);

  const saveObligations = (updated: ObligationItem[]) => {
    setObligations(updated);
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated));
    } catch {}
  };

  const saveHistory = (updated: NoticeHistoryItem[]) => {
    setHistory(updated);
    try {
      localStorage.setItem(historyKey, JSON.stringify(updated));
    } catch {}
  };

  // UNIFICAÇÃO COM AS DESPESAS DOS IMÓVEIS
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
            category: exp.category || "Imóvel",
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

  // Modal de Baixa / Pagamento (Próprio vs Terceiro)
  const [payTarget, setPayTarget] = useState<ObligationItem | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"proprio" | "terceiro">("proprio");
  const [thirdPartyName, setThirdPartyName] = useState("Inquilino");
  const [needsReimbursement, setNeedsReimbursement] = useState(false);

  // Form states para edição
  const [formTitle, setFormTitle] = useState("");
  const [formCategory, setFormCategory] = useState("Fornecedor");
  const [formAmount, setFormAmount] = useState("");
  const [formDue, setFormDue] = useState("");
  const [formCompetence, setFormCompetence] = useState("08/2026");
  const [formStatus, setFormStatus] = useState<ObligationItem["status"]>("pendente");
  const [selectedPropId, setSelectedPropId] = useState("");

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
    const finalAmount = Number(formAmount.replace(/\D/g, "")) / 100 || Number(formAmount) || editingItem.amount;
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

  const handleDelete = (id: string) => {
    const updated = obligations.filter((o) => o.id !== id);
    saveObligations(updated);
    toast.success("Obrigação excluída do sistema!");
  };

  // EXECUTA A BAIXA: SE PAGO POR TERCEIRO, NÃO ALTERA O CAIXA DO CLIENTE
  const handleConfirmPayment = () => {
    if (!payTarget) return;

    const isThird = paymentMethod === "terceiro";
    const exists = obligations.some((o) => o.id === payTarget.id);

    const paidItemData: ObligationItem = {
      ...payTarget,
      status: "pago",
      paidByThirdParty: isThird
        ? {
            isThirdParty: true,
            payerName: thirdPartyName.trim() || "Terceiro",
            needsReimbursement,
          }
        : undefined,
    };

    let updated: ObligationItem[];
    if (exists) {
      updated = obligations.map((o) => (o.id === payTarget.id ? paidItemData : o));
    } else {
      updated = [paidItemData, ...obligations];
    }

    saveObligations(updated);

    // SE FOI PAGO COM SALDO PRÓPRIO DO CLIENTE: Gera o lançamento no caixa para conciliar
    if (!isThird) {
      try {
        const entriesRaw = localStorage.getItem(entriesKey);
        const curEntries = entriesRaw ? JSON.parse(entriesRaw) : [];
        const entryId = `entry-from-ob-${payTarget.id}`;
        const alreadyHasEntry = curEntries.some(
          (e: any) => e.id === entryId || (e.description === payTarget.title && e.amount === payTarget.amount),
        );

        if (!alreadyHasEntry) {
          const newEntry = {
            id: entryId,
            clientId: client.id,
            type: "pagar",
            description: payTarget.title,
            counterparty: payTarget.responsible || client.name,
            category: payTarget.category || "Imóvel / Moradia",
            costCenter: payTarget.propertyName || "Geral",
            due: payTarget.due,
            amount: payTarget.amount,
            status: "pago",
            isReconciled: false,
          };
          localStorage.setItem(entriesKey, JSON.stringify([newEntry, ...curEntries]));
        }
      } catch {}
      toast.success(`Conta quitada com saldo do cliente!`);
    } else {
      toast.success(`Conta quitada por Terceiro (${thirdPartyName})! Seu fluxo de caixa não foi deduzido.`);
    }

    setPayTarget(null);
  };

  const handleReopen = (item: ObligationItem) => {
    const updated = obligations.map((o) =>
      o.id === item.id ? { ...o, status: "pendente" as const, paidByThirdParty: undefined } : o,
    );
    saveObligations(updated);
    toast.info("Obrigação reaberta como PENDENTE!");
  };

  // Diálogo de Aviso WhatsApp
  const [noticeItem, setNoticeItem] = useState<ObligationItem | null>(null);
  const [sendChannel, setSendChannel] = useState<"WhatsApp" | "E-mail">("WhatsApp");
  const [includeDocLink, setIncludeDocLink] = useState(true);
  const [docLinkUrl, setDocLinkUrl] = useState("https://bscbpo.lovable.app/2a-via-boleto.pdf");

  const handleOpenNotice = (item: ObligationItem) => {
    setNoticeItem(item);
    setDocLinkUrl(item.docUrl || `https://bscbpo.lovable.app/docs/${item.id}.pdf`);
  };

  const handleSendNotice = () => {
    if (!noticeItem) return;

    if (sendChannel === "WhatsApp" && prefs.optOutWhatsApp) {
      toast.error("Envio bloqueado: O cliente optou por NÃO receber avisos por WhatsApp.");
      return;
    }
    if (sendChannel === "E-mail" && prefs.optOutEmail) {
      toast.error("Envio bloqueado: O cliente optou por NÃO receber avisos por E-mail.");
      return;
    }

    const messageText = renderNoticeTemplate(customTemplate, {
      clientName: client.name,
      title: noticeItem.title,
      amount: noticeItem.amount,
      due: noticeItem.due,
      category: noticeItem.category,
      status: noticeItem.status,
      propertyName: noticeItem.propertyName,
      code: noticeItem.code,
      docUrl: includeDocLink ? docLinkUrl : undefined,
    });

    if (sendChannel === "WhatsApp") {
      const cleanPhone = prefs.phone.replace(/\D/g, "");
      const fullPhone = cleanPhone.startsWith("55") ? cleanPhone : `55${cleanPhone}`;
      const url = cleanPhone
        ? `https://wa.me/${fullPhone}?text=${encodeURIComponent(messageText)}`
        : `https://wa.me/?text=${encodeURIComponent(messageText)}`;
      window.open(url, "_blank");
    } else {
      const subject = encodeURIComponent(`Lembrete de Pagamento: ${noticeItem.title}`);
      window.open(`mailto:${prefs.email}?subject=${subject}&body=${encodeURIComponent(messageText)}`, "_blank");
    }

    const newLog: NoticeHistoryItem = {
      id: `hist-${Date.now()}`,
      clientId: client.id,
      recipientName: client.name,
      recipientContact: sendChannel === "WhatsApp" ? prefs.phone : prefs.email,
      channel: sendChannel,
      title: noticeItem.title,
      amount: noticeItem.amount,
      due: noticeItem.due,
      sentAt: `${dateBR(new Date().toISOString().slice(0, 10))} às ${new Date().toLocaleTimeString().slice(0, 5)}`,
      status: "Enviado",
      docUrl: includeDocLink ? docLinkUrl : undefined,
    };

    saveHistory([newLog, ...history]);
    toast.success(`Aviso disparado via ${sendChannel}!`);
    setNoticeItem(null);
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
      subtitle={`Gestão de contas, imóveis e pagamentos por terceiros · Cliente: ${client.name}`}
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
      <Tabs defaultValue="obrigacoes" className="space-y-4">
        <TabsList className="bg-secondary/60 p-1">
          <TabsTrigger value="obrigacoes" className="text-xs font-semibold px-4">
            <Receipt className="size-3.5 mr-1.5" /> Obrigações & Contas ({allObligations.length})
          </TabsTrigger>
          <TabsTrigger value="historico" className="text-xs font-semibold px-4">
            <History className="size-3.5 mr-1.5" /> Histórico de Envios ({history.length})
          </TabsTrigger>
          <TabsTrigger value="templates" className="text-xs font-semibold px-4">
            <SlidersHorizontal className="size-3.5 mr-1.5" /> Configurar Mensagens
          </TabsTrigger>
          <TabsTrigger value="preferencias" className="text-xs font-semibold px-4">
            <Mail className="size-3.5 mr-1.5" /> Preferências & Opt-out
          </TabsTrigger>
        </TabsList>

        {/* ABA 1: OBRIGAÇÕES */}
        <TabsContent value="obrigacoes" className="space-y-4">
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

          <div className="grid gap-4 md:grid-cols-2">
            {filtered.map((item) => {
              const isPaidByThird = item.paidByThirdParty?.isThirdParty;

              return (
                <div
                  key={item.id}
                  className="panel p-5 space-y-4 border border-border hover:border-primary/40 transition-all bg-card"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold text-sm text-foreground leading-snug">{item.title}</h3>
                      <p className="text-xs text-muted-foreground mt-1">
                        {item.category} · comp. {item.competence} · vence <strong>{dateBR(item.due)}</strong>
                      </p>

                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                        {item.propertyName && (
                          <Badge variant="outline" className="text-[10px] border-primary/30 text-primary">
                            <Building2 className="size-2.5 mr-1" /> {item.propertyName}
                          </Badge>
                        )}
                        {isPaidByThird && (
                          <Badge className="bg-purple-500/15 text-purple-600 border border-purple-500/30 text-[10px] font-bold">
                            👤 Pago por: {item.paidByThirdParty?.payerName} (Sem débito no caixa)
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
                    <p className="text-xl font-bold num text-foreground">{brl(item.amount)}</p>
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
                        className="h-8 text-xs text-destructive hover:bg-destructive/10"
                        onClick={() => handleDelete(item.id)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-8 text-xs gap-1"
                        onClick={() => handleOpenNotice(item)}
                      >
                        <MessageCircle className="size-3.5" /> Avisar WhatsApp
                      </Button>

                      {item.status !== "pago" ? (
                        <Button
                          size="sm"
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-8 text-xs"
                          onClick={() => {
                            setPayTarget(item);
                            setPaymentMethod("proprio");
                            setThirdPartyName("Inquilino");
                          }}
                        >
                          Marcar Pago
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
                Nenhuma obrigação nesta aba para {client.name}.
              </div>
            )}
          </div>
        </TabsContent>

        {/* ABA 2: HISTÓRICO */}
        <TabsContent value="historico" className="space-y-4">
          <div className="panel p-5 space-y-4">
            <h3 className="text-sm font-bold text-foreground">Histórico de Avisos Disparados</h3>
            {history.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground">Nenhum aviso disparado ainda.</div>
            ) : (
              <div className="divide-y divide-border text-xs">
                {history.map((h) => (
                  <div key={h.id} className="py-3 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-foreground">{h.title}</p>
                      <p className="text-muted-foreground">
                        {h.channel} · {h.recipientContact} · {h.sentAt}
                      </p>
                    </div>
                    <span className="num font-bold">{brl(h.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* ABA 3: TEMPLATES */}
        <TabsContent value="templates" className="space-y-4">
          <div className="panel p-5 space-y-4">
            <h3 className="text-sm font-bold text-foreground">Editor de Mensagem do WhatsApp</h3>
            <Textarea
              rows={8}
              className="font-mono text-xs"
              value={customTemplate}
              onChange={(e) => setCustomTemplate(e.target.value)}
            />
            <Button
              size="sm"
              onClick={() => {
                localStorage.setItem(templateKey, customTemplate);
                toast.success("Template salvo!");
              }}
            >
              Salvar Template
            </Button>
          </div>
        </TabsContent>

        {/* ABA 4: PREFERÊNCIAS */}
        <TabsContent value="preferencias" className="space-y-4">
          <div className="panel p-5 space-y-4 max-w-xl">
            <h3 className="text-sm font-bold text-foreground">Contatos & Opt-out de {client.name}</h3>
            <div className="space-y-3 text-xs">
              <div>
                <Label>WhatsApp</Label>
                <Input value={prefs.phone} onChange={(e) => setPrefs({ ...prefs, phone: e.target.value })} />
              </div>
              <div>
                <Label>E-mail</Label>
                <Input value={prefs.email} onChange={(e) => setPrefs({ ...prefs, email: e.target.value })} />
              </div>
              <Button
                size="sm"
                onClick={() => {
                  localStorage.setItem(prefsKey, JSON.stringify(prefs));
                  toast.success("Preferências salvas!");
                }}
              >
                Salvar Preferências
              </Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* 🌟 MODAL DE BAIXA: SALDO PRÓPRIO VS PAGO POR TERCEIRO */}
      <Dialog open={!!payTarget} onOpenChange={(open) => !open && setPayTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="size-5 text-emerald-500" /> Confirmar Pagamento da Conta
            </DialogTitle>
            <DialogDescription>
              Selecione quem realizou o pagamento de{" "}
              <strong>
                {payTarget?.title} ({payTarget ? brl(payTarget.amount) : ""})
              </strong>
              .
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-xs">
            <div className="space-y-1.5">
              <Label className="font-bold">Quem pagou esta conta?</Label>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={paymentMethod === "proprio" ? "default" : "outline"}
                  onClick={() => setPaymentMethod("proprio")}
                  className={paymentMethod === "proprio" ? "bg-primary font-bold" : ""}
                >
                  <Wallet className="size-3.5 mr-1" /> Saldo do Cliente
                </Button>
                <Button
                  type="button"
                  variant={paymentMethod === "terceiro" ? "default" : "outline"}
                  onClick={() => setPaymentMethod("terceiro")}
                  className={
                    paymentMethod === "terceiro" ? "bg-purple-600 hover:bg-purple-700 text-white font-bold" : ""
                  }
                >
                  <Users className="size-3.5 mr-1" /> Pago por Terceiro
                </Button>
              </div>
            </div>

            {paymentMethod === "terceiro" ? (
              <div className="rounded-xl border border-purple-500/30 bg-purple-500/10 p-3.5 space-y-3">
                <div className="space-y-1">
                  <Label>Nome de quem pagou *</Label>
                  <Input
                    placeholder="Ex: Inquilino, Carlos Silva, Sócio..."
                    value={thirdPartyName}
                    onChange={(e) => setThirdPartyName(e.target.value)}
                  />
                </div>

                <div className="rounded-md bg-background/80 p-2.5 text-muted-foreground leading-relaxed">
                  ✅ <strong>Sem saída de caixa:</strong> A conta do imóvel será marcada como quitada, mas o saldo da
                  sua conta bancária <strong>não será deduzido</strong>.
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-border bg-secondary/30 p-3 text-muted-foreground leading-relaxed">
                O valor de <strong>{payTarget ? brl(payTarget.amount) : ""}</strong> será lançado normalmente como
                despesa paga e estará pronto para conciliação no extrato bancário.
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setPayTarget(null)}>
              Cancelar
            </Button>
            <Button onClick={handleConfirmPayment} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
              Confirmar Quitação
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL DE EDIÇÃO DE OBRIGAÇÃO */}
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
            <div className="space-y-1">
              <Label>Vincular a Imóvel</Label>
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
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingItem(null)}>
              Cancelar
            </Button>
            <Button onClick={handleSaveEdit}>Salvar Alterações</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DIÁLOGO DE AVISO COM 2ª VIA */}
      <Dialog open={!!noticeItem} onOpenChange={(open) => !open && setNoticeItem(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessageCircle className="size-5 text-emerald-500" /> Enviar Aviso no WhatsApp
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2 text-xs">
            <div className="space-y-1">
              <Label>Link da 2ª Via do Boleto / PDF</Label>
              <Input value={docLinkUrl} onChange={(e) => setDocLinkUrl(e.target.value)} />
            </div>
            <div className="rounded-lg border border-border bg-secondary/40 p-3 font-mono text-[11px] whitespace-pre-wrap max-h-40 overflow-y-auto">
              {noticeItem
                ? renderNoticeTemplate(customTemplate, {
                    clientName: client.name,
                    title: noticeItem.title,
                    amount: noticeItem.amount,
                    due: noticeItem.due,
                    category: noticeItem.category,
                    status: noticeItem.status,
                    propertyName: noticeItem.propertyName,
                    docUrl: includeDocLink ? docLinkUrl : undefined,
                  })
                : ""}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNoticeItem(null)}>
              Cancelar
            </Button>
            <Button onClick={handleSendNotice} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
              Disparar WhatsApp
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
                  category: "Fornecedor",
                  competence: "08/2026",
                  due: formDue || new Date().toISOString().slice(0, 10),
                  amount: Number(formAmount.replace(/\D/g, "")) / 100 || 100,
                  status: "pendente",
                  responsible: client.name,
                  visibleToClient: true,
                };
                saveObligations([newOb, ...obligations]);
                toast.success("Obrigação criada!");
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
