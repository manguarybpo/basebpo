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
        content: "Gestão de obrigações, histórico de envios, templates de mensagens e opt-out.",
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
  docUrl?: string;
  code?: string;
};

export function ObrigacoesPage() {
  const { client } = useActiveClient();

  const storageKey = `agrobpo:obligations_v3:${client.id}`;
  const historyKey = `agrobpo:notice_history:${client.id}`;
  const prefsKey = `agrobpo:client_prefs:${client.id}`;
  const templateKey = `agrobpo:notice_template:${client.id}`;

  const [obligations, setObligations] = useState<ObligationItem[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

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
    } catch {}
  }, [client.id, storageKey, historyKey, prefsKey, templateKey]);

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

  const savePrefs = (updated: ClientContactPreferences) => {
    setPrefs(updated);
    try {
      localStorage.setItem(prefsKey, JSON.stringify(updated));
    } catch {}
    toast.success("Preferências de contato salvas!");
  };

  const saveTemplate = (tpl: string) => {
    setCustomTemplate(tpl);
    try {
      localStorage.setItem(templateKey, tpl);
    } catch {}
    toast.success("Template de aviso atualizado!");
  };

  // Diálogo de Aviso com 2ª Via
  const [noticeItem, setNoticeItem] = useState<ObligationItem | null>(null);
  const [sendChannel, setSendChannel] = useState<"WhatsApp" | "E-mail">("WhatsApp");
  const [includeDocLink, setIncludeDocLink] = useState(true);
  const [docLinkUrl, setDocLinkUrl] = useState("https://bscbpo.lovable.app/2a-via-boleto.pdf");

  const [createOpen, setCreateOpen] = useState(false);
  const [formTitle, setFormTitle] = useState("");
  const [formAmount, setFormAmount] = useState("");
  const [formDue, setFormDue] = useState("");

  const handleOpenNotice = (item: ObligationItem) => {
    setNoticeItem(item);
    setDocLinkUrl(item.docUrl || `https://bscbpo.lovable.app/docs/${item.id}.pdf`);
  };

  const handleSendNotice = () => {
    if (!noticeItem) return;

    if (sendChannel === "WhatsApp" && prefs.optOutWhatsApp) {
      toast.error("Envio bloqueado: O cliente optou por NÃO receber avisos por WhatsApp (Opt-out ativo).");
      return;
    }
    if (sendChannel === "E-mail" && prefs.optOutEmail) {
      toast.error("Envio bloqueado: O cliente optou por NÃO receber avisos por E-mail (Opt-out ativo).");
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
    toast.success(`Aviso registrado e enviado via ${sendChannel}!`);
    setNoticeItem(null);
  };

  return (
    <AppShell
      title="Obrigações & Central de Avisos"
      subtitle={`Gestão de contas, histórico de envios e templates de ${client.name}`}
    >
      <Tabs defaultValue="obrigacoes" className="space-y-4">
        <TabsList className="bg-secondary/60 p-1">
          <TabsTrigger value="obrigacoes" className="text-xs font-semibold px-4">
            <Receipt className="size-3.5 mr-1.5" /> Obrigações Ativas ({obligations.length})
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

        {/* ABA 1: OBRIGAÇÕES COM BOTÃO DE AVISAR */}
        <TabsContent value="obrigacoes" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-foreground">Contas & Guias a Pagar</h3>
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

          <div className="grid gap-4 md:grid-cols-2">
            {obligations.map((item) => (
              <div key={item.id} className="panel p-5 space-y-4 border border-border bg-card">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-sm text-foreground">{item.title}</h4>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {item.category} · vence {dateBR(item.due)}
                    </p>
                    {item.propertyName && (
                      <Badge variant="outline" className="text-[10px] mt-1">
                        <Building2 className="size-2.5 mr-1" /> {item.propertyName}
                      </Badge>
                    )}
                  </div>
                  <span className="num font-bold text-base text-foreground">{brl(item.amount)}</span>
                </div>

                <div className="pt-2 border-t border-border flex items-center justify-between gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 text-xs text-destructive"
                    onClick={() => saveObligations(obligations.filter((o) => o.id !== item.id))}
                  >
                    <Trash2 className="size-3.5 mr-1" /> Excluir
                  </Button>
                  <Button
                    size="sm"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-8 text-xs gap-1.5"
                    onClick={() => handleOpenNotice(item)}
                  >
                    <MessageCircle className="size-3.5" /> Avisar Cliente (2ª Via / WhatsApp)
                  </Button>
                </div>
              </div>
            ))}

            {obligations.length === 0 && (
              <div className="col-span-2 panel p-12 text-center text-xs text-muted-foreground">
                Nenhuma obrigação ativa cadastrada.
              </div>
            )}
          </div>
        </TabsContent>

        {/* ABA 2: HISTÓRICO DE ENVIOS */}
        <TabsContent value="historico" className="space-y-4">
          <div className="panel p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-bold text-foreground">Histórico de Avisos Disparados</h3>
                <p className="text-xs text-muted-foreground">
                  Registro de todas as mensagens de cobrança e lembretes enviados
                </p>
              </div>
              <Badge variant="outline" className="text-xs">
                {history.length} envios registrados
              </Badge>
            </div>

            {history.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground">Nenhum aviso disparado ainda.</div>
            ) : (
              <div className="divide-y divide-border text-xs">
                {history.map((h) => (
                  <div key={h.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="outline"
                          className={`text-[9px] ${h.channel === "WhatsApp" ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30" : "bg-blue-500/10 text-blue-600 border-blue-500/30"}`}
                        >
                          {h.channel}
                        </Badge>
                        <strong className="text-foreground">{h.title}</strong>
                      </div>
                      <p className="text-muted-foreground mt-0.5">
                        Destinatário: {h.recipientName} ({h.recipientContact}) · {h.sentAt}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="num font-bold text-foreground">{brl(h.amount)}</p>
                      <Badge className="bg-emerald-500/15 text-emerald-600 border border-emerald-500/30 text-[9px] mt-0.5">
                        {h.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* ABA 3: CONFIGURAR TEMPLATES E PLACEHOLDERS */}
        <TabsContent value="templates" className="space-y-4">
          <div className="panel p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-foreground">Editor de Mensagem & Placeholders</h3>
              <p className="text-xs text-muted-foreground">
                Personalize o texto que o cliente recebe com tags dinâmicas
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {[
                "{cliente}",
                "{titulo}",
                "{valor}",
                "{vencimento}",
                "{dias_restantes}",
                "{categoria}",
                "{imovel}",
                "{linha_digitavel}",
                "{link_documento}",
              ].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setCustomTemplate((prev) => `${prev} ${tag}`)}
                  className="rounded bg-secondary px-2 py-1 text-[11px] font-mono text-primary hover:bg-primary/10 transition-colors"
                >
                  + {tag}
                </button>
              ))}
            </div>

            <Textarea
              rows={9}
              className="font-mono text-xs leading-relaxed"
              value={customTemplate}
              onChange={(e) => setCustomTemplate(e.target.value)}
            />

            <div className="flex items-center justify-between">
              <Button size="sm" variant="outline" onClick={() => saveTemplate(DEFAULT_TEMPLATE)}>
                Restaurar Padrão
              </Button>
              <Button size="sm" onClick={() => saveTemplate(customTemplate)}>
                Salvar Template de Mensagem
              </Button>
            </div>
          </div>
        </TabsContent>

        {/* ABA 4: PREFERÊNCIAS & OPT-OUT */}
        <TabsContent value="preferencias" className="space-y-4">
          <div className="panel p-5 space-y-4 max-w-xl">
            <div>
              <h3 className="text-sm font-bold text-foreground">Canais & Preferências de {client.name}</h3>
              <p className="text-xs text-muted-foreground">
                Configure contatos e travas de privacidade para este cliente
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <Label>Telefone / WhatsApp Principal</Label>
                <Input
                  value={prefs.phone}
                  onChange={(e) => setPrefs({ ...prefs, phone: e.target.value })}
                  placeholder="63999999999"
                />
              </div>
              <div className="space-y-1">
                <Label>E-mail de Notificação Financeira</Label>
                <Input
                  value={prefs.email}
                  onChange={(e) => setPrefs({ ...prefs, email: e.target.value })}
                  placeholder="financeiro@empresa.com"
                />
              </div>

              {/* TRAVAS DE OPT-OUT */}
              <div className="rounded-xl border border-border bg-secondary/20 p-4 space-y-3 pt-3">
                <p className="font-bold text-foreground flex items-center gap-1.5">
                  <AlertTriangle className="size-3.5 text-amber-500" /> Travas de Opt-out (Privacidade do Cliente)
                </p>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prefs.optOutWhatsApp}
                    onChange={(e) => setPrefs({ ...prefs, optOutWhatsApp: e.target.checked })}
                    className="size-4 rounded border-border text-destructive"
                  />
                  <span>
                    Desativar avisos por <strong>WhatsApp</strong> para este cliente
                  </span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prefs.optOutEmail}
                    onChange={(e) => setPrefs({ ...prefs, optOutEmail: e.target.checked })}
                    className="size-4 rounded border-border text-destructive"
                  />
                  <span>
                    Desativar avisos por <strong>E-mail</strong> para este cliente
                  </span>
                </label>
              </div>

              <Button size="sm" onClick={() => savePrefs(prefs)} className="w-full mt-2">
                Salvar Preferências
              </Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* DIÁLOGO AVANÇADO DE AVISO COM 2ª VIA */}
      <Dialog open={!!noticeItem} onOpenChange={(open) => !open && setNoticeItem(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessageCircle className="size-5 text-emerald-500" /> Enviar Aviso de Pagamento
            </DialogTitle>
            <DialogDescription>
              Dispare o lembrete de{" "}
              <strong>
                {noticeItem?.title} ({noticeItem ? brl(noticeItem.amount) : ""})
              </strong>
              .
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Canal de Disparo</Label>
                <Select value={sendChannel} onValueChange={(v: any) => setSendChannel(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="WhatsApp">📱 WhatsApp ({prefs.phone || "Sem número"})</SelectItem>
                    <SelectItem value="E-mail">📧 E-mail ({prefs.email || "Sem e-mail"})</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label>2ª Via do Boleto / Link</Label>
                <Input value={docLinkUrl} onChange={(e) => setDocLinkUrl(e.target.value)} placeholder="https://..." />
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={includeDocLink}
                onChange={(e) => setIncludeDocLink(e.target.checked)}
                className="size-4 rounded border-border text-primary"
              />
              <span>Incluir link da 2ª via do boleto/PDF no texto da mensagem</span>
            </label>

            {/* PRÉVIA AO VIVO DA MENSAGEM */}
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold text-muted-foreground uppercase">Prévia do Texto:</Label>
              <div className="rounded-lg border border-border bg-secondary/40 p-3 font-mono text-[11px] whitespace-pre-wrap max-h-48 overflow-y-auto leading-relaxed">
                {noticeItem
                  ? renderNoticeTemplate(customTemplate, {
                      clientName: client.name,
                      title: noticeItem.title,
                      amount: noticeItem.amount,
                      due: noticeItem.due,
                      category: noticeItem.category,
                      status: noticeItem.status,
                      propertyName: noticeItem.propertyName,
                      code: noticeItem.code,
                      docUrl: includeDocLink ? docLinkUrl : undefined,
                    })
                  : ""}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setNoticeItem(null)}>
              Cancelar
            </Button>
            <Button
              onClick={handleSendNotice}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-1.5"
            >
              <Send className="size-3.5" /> Disparar Aviso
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
