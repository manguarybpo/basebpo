import { useState, useMemo, useRef, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowUp,
  Building2,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  Download,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useActiveClient } from "@/context/client-context";
import { useAuth } from "@/context/auth-context";
import { brl, dateBR, maskCurrency } from "@/lib/format";
import { FileDropzone, type DroppedFile } from "@/components/FileDropzone";
import type { FinancialEntry } from "@/routes/lancamentos";
import {
  deleteBankAccount,
  fetchBankAccounts,
  fetchFinancialEntries,
  insertBankAccount,
  updateBankAccount,
  updateFinancialEntry,
} from "@/lib/remote";

export const Route = createFileRoute("/conciliacao")({
  head: () => ({
    meta: [
      { title: "Conciliação Bancária — BPO Flow" },
      {
        name: "description",
        content: "Conciliação bancária inteligente por banco e conta com seleção de contas.",
      },
    ],
  }),
  component: ConciliacaoPage,
});

export type ClientBankAccount = {
  id: string;
  clientId: string;
  bankName: string;
  type: "corrente" | "aplicacao" | "carteira" | "poupanca";
  code: string;
  agency: string;
  account: string;
  initialBalance: number;
};

export function ConciliacaoPage() {
  const { client } = useActiveClient();
  const { user: authUser } = useAuth();

  const [clientAccounts, setClientAccounts] = useState<ClientBankAccount[]>([]);
  const [entries, setEntries] = useState<FinancialEntry[]>([]);

  useEffect(() => {
    if (!authUser) {
      setClientAccounts([]);
      setEntries([]);
      return;
    }
    let active = true;
    void Promise.all([fetchBankAccounts(client.id), fetchFinancialEntries(client.id)])
      .then(([accs, ents]) => {
        if (!active) return;
        setClientAccounts(accs);
        setEntries(ents);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [authUser?.id, client.id]);

  // Modais de Contas Bancárias
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<ClientBankAccount | null>(null);

  const [bName, setBName] = useState("");
  const [bType, setBType] = useState<ClientBankAccount["type"]>("corrente");
  const [bAgency, setBAgency] = useState("");
  const [bAccount, setBAccount] = useState("");
  const [bBalance, setBBalance] = useState("");

  // Filtro de abas por conta
  const [activeAccountTab, setActiveAccountTab] = useState<string>("all");

  // Modal de Conciliação / Baixa em Conta Selecionada
  const [reconcileTarget, setReconcileTarget] = useState<FinancialEntry | null>(null);
  const [selectedAccountId, setSelectedAccountId] = useState<string>("");
  const [settlementDate, setSettlementDate] = useState<string>(
    new Date().toISOString().slice(0, 10),
  );
  const [receiptFiles, setReceiptFiles] = useState<DroppedFile[]>([]);

  // 1. SALVAR / EDITAR CONTA BANCÁRIA
  const handleSaveAccount = async () => {
    if (!bName.trim()) {
      toast.error("Informe o nome do banco.");
      return;
    }

    const initBal = Number(bBalance.replace(/\D/g, "")) / 100 || Number(bBalance) || 0;

    if (editingAccount) {
      const patch = {
        bank_name: bName.trim(),
        type: bType,
        agency: bAgency.trim() || "0001",
        account: bAccount.trim() || "00000-0",
        initial_balance: initBal,
      };
      setClientAccounts((prev) =>
        prev.map((a) =>
          a.id === editingAccount.id
            ? {
                ...a,
                bankName: patch.bank_name,
                type: bType,
                agency: patch.agency,
                account: patch.account,
                initialBalance: initBal,
              }
            : a,
        ),
      );
      try {
        await updateBankAccount(editingAccount.id, patch);
        toast.success("Conta bancária atualizada com sucesso!");
      } catch {
        toast.error("Erro ao atualizar conta bancária.");
      }
      setEditingAccount(null);
    } else {
      try {
        const newAcc = await insertBankAccount({
          clientId: client.id,
          bankName: bName.trim(),
          type: bType,
          code: "000",
          agency: bAgency.trim() || "0001",
          account: bAccount.trim() || "00000-0",
          initialBalance: initBal,
        });
        setClientAccounts((prev) => [...prev, newAcc]);
        toast.success(`Conta "${newAcc.bankName}" cadastrada com sucesso!`);
      } catch {
        toast.error("Erro ao cadastrar conta bancária.");
      }
    }

    setBName("");
    setBAgency("");
    setBAccount("");
    setBBalance("");
    setAccountModalOpen(false);
  };

  const openEditAccount = (acc: ClientBankAccount) => {
    setEditingAccount(acc);
    setBName(acc.bankName);
    setBType(acc.type);
    setBAgency(acc.agency);
    setBAccount(acc.account);
    setBBalance(String(acc.initialBalance || 0));
    setAccountModalOpen(true);
  };

  const handleDeleteAccount = (id: string) => {
    setClientAccounts((prev) => prev.filter((a) => a.id !== id));
    if (activeAccountTab === id) setActiveAccountTab("all");
    deleteBankAccount(id).catch(() => toast.error("Erro ao remover conta bancária."));
    toast.success("Conta bancária removida!");
  };

  // 2. ATRIBUIR/REATRIBUIR A CONTA DE ORIGEM DE UM LANÇAMENTO (usada pelo filtro em abas)
  const handleAssignAccount = (entryId: string, accountId: string) => {
    setEntries((prev) => prev.map((e) => (e.id === entryId ? { ...e, accountId } : e)));
    updateFinancialEntry(entryId, { account_id: accountId }).catch(() => undefined);
  };

  // 3. ABRIR MODAL PARA CONCILIAR NA CONTA ESCOLHIDA
  const openReconcileModal = (entry: FinancialEntry) => {
    setReconcileTarget(entry);
    setSelectedAccountId(entry.accountId || clientAccounts[0]?.id || "");
    setSettlementDate(entry.due || new Date().toISOString().slice(0, 10));
    setReceiptFiles([]);
  };

  // 4. CONFIRMAR CONCILIAÇÃO
  const handleConfirmReconcile = async () => {
    if (!reconcileTarget) return;

    const accountObj = clientAccounts.find((a) => a.id === selectedAccountId) || clientAccounts[0];
    const targetAccountName = accountObj?.bankName || "Conta Corrente";
    const newStatus: FinancialEntry["status"] =
      reconcileTarget.type === "receber" ? "recebido" : "pago";
    const receiptNames = receiptFiles.map((f) => f.name);

    setEntries((prev) =>
      prev.map((e) =>
        e.id === reconcileTarget.id
          ? {
              ...e,
              isReconciled: true,
              status: newStatus,
              reconciledAccount: targetAccountName,
              reconciledDate: settlementDate,
              accountId: accountObj?.id,
              receipts: receiptNames,
            }
          : e,
      ),
    );

    try {
      await updateFinancialEntry(reconcileTarget.id, {
        is_reconciled: true,
        status: newStatus,
        reconciled_account: targetAccountName,
        reconciled_date: settlementDate,
        account_id: accountObj?.id ?? null,
        receipts: receiptNames,
      });
      toast.success(
        `Lançamento "${reconcileTarget.description}" concilidado na conta ${targetAccountName}!`,
      );
    } catch {
      toast.error("Erro ao conciliar lançamento.");
    }
    setReconcileTarget(null);
    setReceiptFiles([]);
  };

  // 5. DESFAZER CONCILIAÇÃO
  const handleUndoReconcile = (id: string) => {
    setEntries((prev) =>
      prev.map((e) =>
        e.id === id ? { ...e, isReconciled: false, reconciledAccount: undefined } : e,
      ),
    );
    updateFinancialEntry(id, { is_reconciled: false, reconciled_account: null }).catch(
      () => undefined,
    );
    toast.success("Conciliação desfeita!");
  };

  const filteredEntries =
    activeAccountTab === "all"
      ? entries
      : entries.filter((e) => (e.accountId ?? clientAccounts[0]?.id) === activeAccountTab);

  const unconciliatedEntries = filteredEntries.filter((e) => !e.isReconciled);

  return (
    <AppShell
      title="Conciliação Bancária"
      subtitle={`Gestão de contas e liquidação de lançamentos · Cliente: ${client.name}`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            onClick={() => {
              setEditingAccount(null);
              setBName("");
              setBAgency("0001");
              setBAccount("");
              setBBalance("");
              setAccountModalOpen(true);
            }}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
          >
            <Plus className="size-4 mr-1" /> Nova Conta Bancária
          </Button>

          <Link to="/lancamentos">
            <Button size="sm" variant="outline">
              <Receipt className="size-4 mr-1" /> Ver Lançamentos
            </Button>
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        {/* SEÇÃO DE CONTAS BANCÁRIAS CADASTRADAS */}
        <div className="panel p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Landmark className="size-4 text-primary" /> Contas Bancárias de {client.name}
              </h3>
              <p className="text-xs text-muted-foreground">
                Adicione, edite ou exclua as contas e bancos do cliente
              </p>
            </div>
            <Badge variant="outline" className="text-xs">
              {clientAccounts.length} contas ativas
            </Badge>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {clientAccounts.map((acc) => (
              <div
                key={acc.id}
                className="rounded-xl border border-border bg-secondary/20 p-4 space-y-3 flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="rounded-lg bg-primary/10 p-2 text-primary">
                      <Landmark className="size-4" />
                    </span>
                    <div>
                      <h4 className="font-bold text-sm text-foreground">{acc.bankName}</h4>
                      <p className="text-xs text-muted-foreground">
                        Ag: {acc.agency} · CC: {acc.account}
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-[10px] uppercase font-semibold">
                    {acc.type}
                  </Badge>
                </div>

                <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    Saldo Base:{" "}
                    <strong className="text-foreground">{brl(acc.initialBalance || 0)}</strong>
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-primary"
                      onClick={() => openEditAccount(acc)}
                    >
                      <Pencil className="size-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-destructive hover:bg-destructive/10"
                      onClick={() => handleDeleteAccount(acc.id)}
                    >
                      <Trash2 className="size-3" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}

            {clientAccounts.length === 0 && (
              <div className="col-span-full py-8 text-center text-xs text-muted-foreground space-y-2">
                <p>Nenhuma conta bancária cadastrada.</p>
                <Button size="sm" variant="outline" onClick={() => setAccountModalOpen(true)}>
                  <Plus className="size-3.5 mr-1" /> Cadastrar Primeira Conta
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* ABAS DE FILTRO POR CONTA */}
        <Tabs value={activeAccountTab} onValueChange={setActiveAccountTab}>
          <TabsList className="flex-wrap h-auto bg-secondary/60 p-1 gap-1">
            <TabsTrigger value="all" className="text-xs">
              Todas as Contas
            </TabsTrigger>
            {clientAccounts.map((acc) => (
              <TabsTrigger key={acc.id} value={acc.id} className="text-xs">
                {acc.bankName}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {/* LISTA DE LANÇAMENTOS PARA CONCILIAÇÃO / BAIXA */}
        <div className="panel p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Receipt className="size-4 text-emerald-500" /> Lançamentos Prontos para Conciliar (
                {entries.length})
              </h3>
              <p className="text-xs text-muted-foreground">
                Clique em "Conciliar" para escolher em qual banco a transação ocorreu
              </p>
            </div>
            <Badge variant="outline" className="text-xs text-amber-600 border-amber-500/30">
              {unconciliatedEntries.length} pendentes de baixa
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
          ) : filteredEntries.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground space-y-2">
              <Landmark className="mx-auto size-8 text-muted-foreground/40" />
              <p className="font-semibold text-foreground">Nenhum lançamento nesta conta ainda.</p>
              <Button size="sm" variant="outline" onClick={() => setActiveAccountTab("all")}>
                Ver todas as contas
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-border/60 text-sm">
              {filteredEntries.map((entry) => {
                const isIncome = entry.type === "receber";

                return (
                  <div
                    key={entry.id}
                    className="py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-secondary/20 px-3 rounded-lg transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <strong className="text-foreground text-xs">{entry.description}</strong>
                        <Badge variant="secondary" className="text-[9px]">
                          {entry.category}
                        </Badge>
                        {entry.isReconciled ? (
                          <Badge className="bg-emerald-500/15 text-emerald-600 border border-emerald-500/30 text-[9px] gap-1 font-bold">
                            <CheckCircle2 className="size-2.5" /> Conciliado em:{" "}
                            {entry.reconciledAccount || "Conta"}
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="text-amber-600 border-amber-500/30 text-[9px] font-bold"
                          >
                            Pendente de Conciliação
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Vencimento: {dateBR(entry.due)} · Favorecido: {entry.counterparty}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      {!entry.isReconciled && clientAccounts.length > 0 && (
                        <Select
                          value={entry.accountId || clientAccounts[0]?.id || ""}
                          onValueChange={(v) => handleAssignAccount(entry.id, v)}
                        >
                          <SelectTrigger className="h-7 w-36 text-[11px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {clientAccounts.map((acc) => (
                              <SelectItem key={acc.id} value={acc.id} className="text-xs">
                                {acc.bankName}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}

                      <span
                        className={`num font-bold text-sm ${isIncome ? "text-emerald-600" : "text-destructive"}`}
                      >
                        {isIncome ? `+ ${brl(entry.amount)}` : `- ${brl(entry.amount)}`}
                      </span>

                      {!entry.isReconciled ? (
                        <Button
                          size="sm"
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-8 text-xs gap-1"
                          onClick={() => openReconcileModal(entry)}
                        >
                          <Check className="size-3.5" /> Conciliar na Conta
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 text-xs text-muted-foreground hover:text-destructive"
                          onClick={() => handleUndoReconcile(entry.id)}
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
      </div>

      {/* MODAL DE CONCILIAÇÃO COM SELEÇÃO DO BANCO E COMPROVANTE */}
      <Dialog open={!!reconcileTarget} onOpenChange={(open) => !open && setReconcileTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="size-5 text-emerald-500" /> Confirmar Conciliação Bancária
            </DialogTitle>
            <DialogDescription>
              Selecione em qual conta bancária{" "}
              <strong>
                {reconcileTarget?.description} ({reconcileTarget ? brl(reconcileTarget.amount) : ""}
                )
              </strong>{" "}
              foi {reconcileTarget?.type === "receber" ? "recebido" : "pago"}.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div className="space-y-1">
              <Label>Selecione a Conta Bancária do Cliente *</Label>
              <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="Selecione o banco..." />
                </SelectTrigger>
                <SelectContent>
                  {clientAccounts.map((acc) => (
                    <SelectItem key={acc.id} value={acc.id}>
                      🏛️ {acc.bankName} (Ag: {acc.agency} · CC: {acc.account})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label>Data da Efetivação / Extrato</Label>
              <Input
                type="date"
                value={settlementDate}
                onChange={(e) => setSettlementDate(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <Label>Comprovante do Pagamento/Recebimento</Label>
              <FileDropzone
                files={receiptFiles}
                onFilesAdded={(newFiles) =>
                  setReceiptFiles((prev) => [
                    ...prev,
                    ...newFiles.map((f) => ({ name: f.name, size: f.size })),
                  ])
                }
                onRemove={(name) => setReceiptFiles((prev) => prev.filter((f) => f.name !== name))}
              />
            </div>

            <div className="rounded-lg border border-border bg-secondary/30 p-3 text-muted-foreground leading-relaxed">
              Ao confirmar, o lançamento será marcado como <strong>CONCILIADO</strong> e computará
              como liquidado no extrato desta conta bancária.
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setReconcileTarget(null)}>
              Cancelar
            </Button>
            <Button
              onClick={handleConfirmReconcile}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
            >
              Confirmar Conciliação
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL CADASTRAR / EDITAR CONTA BANCÁRIA */}
      <Dialog open={accountModalOpen} onOpenChange={setAccountModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingAccount ? "Editar Conta Bancária" : "Nova Conta Bancária"}
            </DialogTitle>
            <DialogDescription>Cadastre as contas financeiras de {client.name}.</DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div className="space-y-1">
              <Label>Nome do Banco / Instituição *</Label>
              <Input
                placeholder="Ex: Mercado Pago, Nubank, Banco do Brasil, Sicredi..."
                value={bName}
                onChange={(e) => setBName(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>Tipo de Conta</Label>
                <Select value={bType} onValueChange={(v: any) => setBType(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="corrente">Conta Corrente</SelectItem>
                    <SelectItem value="carteira">Carteira Digital (Pix)</SelectItem>
                    <SelectItem value="poupanca">Conta Poupança</SelectItem>
                    <SelectItem value="aplicacao">Investimento / CDB</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Saldo Inicial (R$)</Label>
                <Input
                  placeholder="R$ 0,00"
                  value={bBalance}
                  onChange={(e) => setBBalance(maskCurrency(e.target.value))}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>Agência</Label>
                <Input
                  placeholder="0001"
                  value={bAgency}
                  onChange={(e) => setBAgency(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Número da Conta</Label>
                <Input
                  placeholder="123456-7"
                  value={bAccount}
                  onChange={(e) => setBAccount(e.target.value)}
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setAccountModalOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={handleSaveAccount}
              className="bg-primary text-primary-foreground font-bold"
            >
              Salvar Conta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
