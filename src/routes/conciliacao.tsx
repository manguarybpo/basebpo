import { useState, useMemo, useRef, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowUp,
  Building2,
  Check,
  CheckCheck,
  CheckCircle2,
  ClipboardPaste,
  Clock,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
  FileUp,
  History,
  Landmark,
  Layers,
  Paperclip,
  Pencil,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Sparkles,
  Split,
  Trash2,
  UploadCloud,
  Wallet,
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
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useActiveClient } from "@/context/client-context";
import { brl, dateBR } from "@/lib/format";

export const Route = createFileRoute("/conciliacao")({
  head: () => ({
    meta: [
      { title: "Conciliação Bancária — BPO Flow" },
      {
        name: "description",
        content: "Conciliação bancária inteligente por banco e conta com integração de lançamentos.",
      },
    ],
  }),
  component: ConciliacaoPage,
});

export type ClientBankAccount = {
  id: string;
  clientId: string;
  bankName: string;
  type: "corrente" | "aplicacao" | "carteira";
  code: string;
  agency: string;
  account: string;
};

export function ConciliacaoPage() {
  const { client } = useActiveClient();
  const accountsKey = `agrobpo:accounts:${client.id}`;
  const linesKey = `agrobpo:banklines:${client.id}`;
  const entriesKey = `agrobpo:entries:${client.id}`;

  const [clientAccounts, setClientAccounts] = useState<ClientBankAccount[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(accountsKey);
      return saved
        ? JSON.parse(saved)
        : [
            {
              id: "acc-inter",
              clientId: client.id,
              bankName: "Banco Inter",
              type: "corrente",
              code: "077",
              agency: "0001",
              account: "982104-5",
            },
          ];
    } catch {
      return [];
    }
  });

  const [bankLines, setBankLines] = useState<any[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(linesKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [entries, setEntries] = useState<any[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(entriesKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const savedAcc = localStorage.getItem(accountsKey);
      if (savedAcc) setClientAccounts(JSON.parse(savedAcc));
      const savedLines = localStorage.getItem(linesKey);
      if (savedLines) setBankLines(JSON.parse(savedLines));
      const savedEnt = localStorage.getItem(entriesKey);
      if (savedEnt) setEntries(JSON.parse(savedEnt));
    } catch {}
  }, [client.id, accountsKey, linesKey, entriesKey]);

  const saveEntries = (newEntries: any[]) => {
    setEntries(newEntries);
    try {
      localStorage.setItem(entriesKey, JSON.stringify(newEntries));
    } catch {}
  };

  const saveLines = (newLines: any[]) => {
    setBankLines(newLines);
    try {
      localStorage.setItem(linesKey, JSON.stringify(newLines));
    } catch {}
  };

  const [activeTab, setActiveTab] = useState<"extrato" | "lancamentos">("lancamentos");
  const [activeAccountId, setActiveAccountId] = useState<string>(clientAccounts[0]?.id || "acc-inter");
  const [search, setSearch] = useState("");

  // Dar Baixa e Conciliar um lançamento interno
  const handleReconcileInternalEntry = (entry: any) => {
    const accountObj = clientAccounts.find((a) => a.id === activeAccountId) || clientAccounts[0];
    const updated = entries.map((e) =>
      e.id === entry.id
        ? {
            ...e,
            isReconciled: true,
            status: e.type === "receber" ? "recebido" : "pago",
            reconciledAccount: accountObj?.bankName,
          }
        : e,
    );
    saveEntries(updated);
    toast.success(`Lançamento "${entry.description}" concilidado na conta ${accountObj?.bankName || "Corrente"}!`);
  };

  const unconciliatedEntries = entries.filter((e) => !e.isReconciled);

  return (
    <AppShell
      title="Conciliação Bancária"
      subtitle={`Cruzamento de extrato e liquidação de lançamentos · Cliente: ${client.name}`}
      actions={
        <div className="flex items-center gap-2">
          <Link to="/lancamentos">
            <Button size="sm" variant="outline">
              <Plus className="size-4 mr-1" /> Novo Lançamento
            </Button>
          </Link>
        </div>
      }
    >
      <div className="space-y-4">
        {/* SELETOR DE CONTAS BANCÁRIAS DO CLIENTE */}
        <section className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex flex-wrap items-center gap-2">
            {clientAccounts.map((acc) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => setActiveAccountId(acc.id)}
                className={`flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-all ${
                  acc.id === activeAccountId
                    ? "border-primary bg-primary/10 text-primary font-bold shadow-sm"
                    : "border-border bg-card text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                }`}
              >
                <Landmark className="size-3.5 text-primary" />
                <span>{acc.bankName}</span>
                <span className="num text-[11px] opacity-70">({acc.account})</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant={activeTab === "lancamentos" ? "default" : "outline"}
              onClick={() => setActiveTab("lancamentos")}
              className={activeTab === "lancamentos" ? "bg-emerald-600 text-white font-bold" : ""}
            >
              <Receipt className="size-3.5 mr-1.5" /> Lançamentos a Conciliar ({unconciliatedEntries.length})
            </Button>
            <Button
              size="sm"
              variant={activeTab === "extrato" ? "default" : "outline"}
              onClick={() => setActiveTab("extrato")}
            >
              <FileText className="size-3.5 mr-1.5" /> Extrato OFX/CSV ({bankLines.length})
            </Button>
          </div>
        </section>

        {/* ABA 1: LANÇAMENTOS DO CLIENTE PRONTOS PARA CONCILIAÇÃO / BAIXA */}
        {activeTab === "lancamentos" && (
          <div className="panel p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-bold text-foreground">Lançamentos Financeiros de {client.name}</h3>
                <p className="text-xs text-muted-foreground">
                  Clique em "Conciliar" para vincular e dar baixa na conta bancária ativa
                </p>
              </div>
              <Badge variant="outline" className="text-xs">
                {entries.length} lançamentos totais
              </Badge>
            </div>

            {entries.length === 0 ? (
              <div className="py-12 text-center text-sm text-muted-foreground space-y-2">
                <Receipt className="mx-auto size-8 text-muted-foreground/40" />
                <p className="font-semibold text-foreground">Nenhum lançamento cadastrado.</p>
                <Link to="/lancamentos">
                  <Button size="sm">Ir para Lançamentos</Button>
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-border/60 text-sm">
                {entries.map((entry) => {
                  const isIncome = entry.type === "receber";

                  return (
                    <div
                      key={entry.id}
                      className="py-3.5 flex items-center justify-between gap-3 hover:bg-secondary/20 px-2 rounded-lg transition-colors"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <strong className="text-foreground text-xs">{entry.description}</strong>
                          <Badge variant="secondary" className="text-[9px]">
                            {entry.category}
                          </Badge>
                          {entry.isReconciled ? (
                            <Badge className="bg-emerald-500/15 text-emerald-600 border border-emerald-500/30 text-[9px] gap-1">
                              <CheckCircle2 className="size-2.5" /> Conciliado (
                              {entry.reconciledAccount || "Conta Corrente"})
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-amber-600 border-amber-500/30 text-[9px]">
                              Pendente de Conciliação
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Vencimento: {dateBR(entry.due)} · Favorecido: {entry.counterparty}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className={`num font-bold text-sm ${isIncome ? "text-emerald-600" : "text-destructive"}`}>
                          {isIncome ? `+ ${brl(entry.amount)}` : `- ${brl(entry.amount)}`}
                        </span>

                        {!entry.isReconciled ? (
                          <Button
                            size="sm"
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-8 text-xs"
                            onClick={() => handleReconcileInternalEntry(entry)}
                          >
                            <Check className="size-3.5 mr-1" /> Conciliar na Conta
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 text-xs text-muted-foreground"
                            onClick={() => {
                              const updated = entries.map((e) =>
                                e.id === entry.id ? { ...e, isReconciled: false } : e,
                              );
                              saveEntries(updated);
                              toast.success("Conciliação desfeita.");
                            }}
                          >
                            Desfazer
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ABA 2: EXTRATO OFX */}
        {activeTab === "extrato" && (
          <div className="panel p-12 text-center text-sm text-muted-foreground space-y-3">
            <CheckCheck className="mx-auto size-9 text-muted-foreground/50" />
            <p className="font-semibold text-foreground">Extrato Bancário OFX / CSV de {client.name}</p>
            <p className="text-xs max-w-sm mx-auto">
              Você pode importar arquivos OFX diretamente do seu Internet Banking para conferir linha a linha.
            </p>
          </div>
        )}
      </div>
    </AppShell>
  );
}
