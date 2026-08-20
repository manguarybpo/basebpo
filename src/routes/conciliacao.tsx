import { useState, useMemo, useRef, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCheck,
  ClipboardPaste,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
  FileUp,
  History,
  Landmark,
  Paperclip,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Split,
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
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useActiveClient } from "@/context/client-context";
import type { BankLine } from "@/lib/mock-data";
import { brl, dateBR } from "@/lib/format";

export const Route = createFileRoute("/conciliacao")({
  head: () => ({
    meta: [
      { title: "Conciliação Bancária — BPO Flow" },
      {
        name: "description",
        content: "Conciliação bancária inteligente por banco e conta com validação de colunas.",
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

type ImportBatch = {
  id: string;
  filename: string;
  bankAccount: string;
  importedAt: string;
  count: number;
  totalAmount: number;
};

type ValidationPreview = {
  validRows: BankLine[];
  errors: string[];
  totalAmount: number;
};

function getOfxTagValue(chunk: string, tag: string): string {
  const openTag = "<" + tag + ">";
  const idx = chunk.toUpperCase().indexOf(openTag.toUpperCase());
  if (idx === -1) return "";
  const sub = chunk.slice(idx + openTag.length);
  const endIdx = sub.indexOf("<");
  const raw = endIdx === -1 ? sub : sub.slice(0, endIdx);
  return raw.replace(/[\r\n]+/g, " ").trim();
}

export function ConciliacaoPage() {
  const { client } = useActiveClient();
  const accountsKey = `agrobpo:accounts:${client.id}`;
  const linesKey = `agrobpo:banklines:${client.id}`;

  const [clientAccounts, setClientAccounts] = useState<ClientBankAccount[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(accountsKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [bankLines, setBankLines] = useState<BankLine[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(linesKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const savedAcc = localStorage.getItem(accountsKey);
      setClientAccounts(savedAcc ? JSON.parse(savedAcc) : []);
      const savedLines = localStorage.getItem(linesKey);
      setBankLines(savedLines ? JSON.parse(savedLines) : []);
    } catch {
      setClientAccounts([]);
      setBankLines([]);
    }
  }, [client.id, accountsKey, linesKey]);

  const saveAccounts = (newAccs: ClientBankAccount[]) => {
    setClientAccounts(newAccs);
    try {
      localStorage.setItem(accountsKey, JSON.stringify(newAccs));
    } catch {}
  };

  const saveLines = (newLines: BankLine[]) => {
    setBankLines(newLines);
    try {
      localStorage.setItem(linesKey, JSON.stringify(newLines));
    } catch {}
  };

  const [activeAccountId, setActiveAccountId] = useState<string>(clientAccounts[0]?.id || "");
  const [search, setSearch] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const [addAccountOpen, setAddAccountOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [preview, setPreview] = useState<ValidationPreview | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [bName, setBName] = useState("Banco Inter");
  const [bType, setBType] = useState<ClientBankAccount["type"]>("corrente");
  const [bAgency, setBAgency] = useState("0001");
  const [bAccount, setBAccount] = useState("");

  const [importHistory, setImportHistory] = useState<ImportBatch[]>([]);
  const activeAccount = clientAccounts.find((a) => a.id === activeAccountId) || clientAccounts[0];

  const filteredLines = useMemo(() => {
    return bankLines.filter((b) => b.description.toLowerCase().includes(search.toLowerCase()));
  }, [bankLines, search]);

  const handleAddAccount = () => {
    if (!bAccount.trim()) {
      toast.error("Informe o número da conta.");
      return;
    }
    const created: ClientBankAccount = {
      id: `acc-${Date.now()}`,
      clientId: client.id,
      bankName: bName,
      type: bType,
      code: "0000",
      agency: bAgency,
      account: bAccount.trim(),
    };
    const updated = [...clientAccounts, created];
    saveAccounts(updated);
    setActiveAccountId(created.id);
    toast.success(`Conta ${created.bankName} cadastrada!`);
    setBAccount("");
    setAddAccountOpen(false);
  };

  const handleConfirmReconciliation = (line: BankLine) => {
    const remaining = bankLines.filter((b) => b.id !== line.id);
    saveLines(remaining);
    toast.success(`Transação de ${brl(Math.abs(line.amount))} conciliada!`);
  };

  const handleIgnoreLine = (lineId: string) => {
    const remaining = bankLines.filter((b) => b.id !== lineId);
    saveLines(remaining);
    toast.info("Lançamento desconsiderado.");
  };

  const validateAndParseCsv = (text: string): ValidationPreview => {
    const lines = text
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const errors: string[] = [];
    if (lines.length === 0) return { validRows: [], errors: ["Arquivo vazio."], totalAmount: 0 };

    const firstLine = lines[0] || "";
    const delim = firstLine.includes(";") ? ";" : firstLine.includes("\t") ? "\t" : ",";
    const headers = firstLine.split(delim).map((h) => h.toLowerCase().trim());

    const dateIdx = headers.findIndex((h) => h.includes("data") || h.includes("date"));
    const descIdx = headers.findIndex((h) => h.includes("descri") || h.includes("memo") || h.includes("hist"));
    const valIdx = headers.findIndex((h) => h.includes("valor") || h.includes("amount"));

    if (dateIdx === -1) errors.push("Coluna de Data não identificada.");
    if (descIdx === -1) errors.push("Coluna de Descrição não identificada.");
    if (valIdx === -1) errors.push("Coluna de Valor (R$) não identificada.");

    const dataLines = dateIdx !== -1 || descIdx !== -1 || valIdx !== -1 ? lines.slice(1) : lines;

    const validRows: BankLine[] = dataLines
      .map((line, idx) => {
        const parts = line.split(delim);
        const rawDate = parts[dateIdx !== -1 ? dateIdx : 0]?.trim() || "";
        const desc = parts[descIdx !== -1 ? descIdx : 1]?.trim() || "Lançamento";
        const rawVal = parts[valIdx !== -1 ? valIdx : parts.length - 1]?.trim() || "0";
        const cleanVal = rawVal.replace("R$", "").replace(/\s/g, "").replace(/\./g, "").replace(",", ".");
        const amount = Number(cleanVal) || 0;

        let formattedDate = rawDate;
        if (rawDate.includes("/")) {
          const [d, m, y] = rawDate.split("/");
          formattedDate = `${y}-${m}-${d}`;
        }

        return {
          id: `csv-${Date.now()}-${idx}`,
          clientId: client.id,
          date: formattedDate || new Date().toISOString().slice(0, 10),
          description: desc.replace(/^"+|"+$/g, ""),
          amount,
          account: activeAccount?.bankName || "Conta Bancária",
          kind: "manual" as BankLine["kind"],
        };
      })
      .filter((r) => r.amount !== 0);

    const totalAmount = validRows.reduce((acc, r) => acc + Math.abs(r.amount), 0);
    return { validRows, errors, totalAmount };
  };

  const confirmImport = () => {
    if (!preview || preview.validRows.length === 0) return;
    const updated = [...preview.validRows, ...bankLines];
    saveLines(updated);
    toast.success(`${preview.validRows.length} transações importadas com sucesso!`);
    setPreview(null);
    setImportOpen(false);
    setPasteText("");
  };

  return (
    <AppShell
      title="Conciliação Bancária"
      subtitle={`Confronto de extratos e contas · Cliente: ${client.name}`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Dialog open={addAccountOpen} onOpenChange={setAddAccountOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline">
                <Plus className="size-4" /> Nova Conta Bancária
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Cadastrar Conta Bancária do Cliente</DialogTitle>
                <DialogDescription>Adicione a instituição para conciliar extratos de {client.name}.</DialogDescription>
              </DialogHeader>
              <div className="space-y-3 py-2">
                <div className="space-y-1">
                  <Label>Banco / Instituição</Label>
                  <Select value={bName} onValueChange={setBName}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Banco Inter">Banco Inter</SelectItem>
                      <SelectItem value="Nubank">Nubank</SelectItem>
                      <SelectItem value="Mercado Pago">Mercado Pago</SelectItem>
                      <SelectItem value="Banco do Brasil">Banco do Brasil</SelectItem>
                      <SelectItem value="Caixa Econômica">Caixa Econômica</SelectItem>
                      <SelectItem value="Sicredi">Sicredi</SelectItem>
                      <SelectItem value="Sicoob">Sicoob</SelectItem>
                      <SelectItem value="Bradesco">Bradesco</SelectItem>
                      <SelectItem value="Itaú">Itaú</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label>Agência</Label>
                    <Input value={bAgency} onChange={(e) => setBAgency(e.target.value)} placeholder="0001" />
                  </div>
                  <div className="space-y-1">
                    <Label>Número da Conta</Label>
                    <Input value={bAccount} onChange={(e) => setBAccount(e.target.value)} placeholder="123456-7" />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setAddAccountOpen(false)}>
                  Cancelar
                </Button>
                <Button onClick={handleAddAccount}>Salvar Conta</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={importOpen} onOpenChange={setImportOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white">
                <FileUp className="size-4" /> Importar Extrato
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Importar Extrato Bancário</DialogTitle>
                <DialogDescription>
                  Selecione ou arraste o arquivo <strong>.OFX</strong>, <strong>.PDF</strong> ou <strong>.CSV</strong>.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-2">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer.files[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (ev) => {
                        const c = ev.target?.result as string;
                        if (c) setPreview(validateAndParseCsv(c));
                      };
                      reader.readAsText(file, "ISO-8859-1");
                    }
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition-all ${
                    isDragging ? "border-primary bg-primary/15" : "border-primary/40 bg-primary/5 hover:bg-primary/10"
                  }`}
                >
                  <UploadCloud className="mx-auto size-9 text-primary mb-2 animate-bounce" />
                  <p className="font-bold text-sm text-foreground">Arraste o arquivo aqui</p>
                  <p className="text-xs text-muted-foreground mt-1">ou clique para selecionar (.OFX, .CSV, .PDF)</p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.ofx,.csv,.txt"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onload = (ev) => {
                          const c = ev.target?.result as string;
                          if (c) setPreview(validateAndParseCsv(c));
                        };
                        reader.readAsText(file, "ISO-8859-1");
                      }
                    }}
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Ou cole linhas do Excel:</Label>
                  <Textarea
                    placeholder="14/08/2026;PIX Pagamento;-150,00"
                    rows={3}
                    value={pasteText}
                    onChange={(e) => {
                      setPasteText(e.target.value);
                      if (e.target.value.trim()) setPreview(validateAndParseCsv(e.target.value));
                    }}
                  />
                </div>

                {preview && (
                  <div className="rounded-lg border border-border bg-secondary/40 p-3 text-xs space-y-1">
                    <p className="font-semibold text-foreground">
                      Validação: {preview.validRows.length} transações identificadas
                    </p>
                    <p className="text-muted-foreground">
                      Total do lote: <strong className="text-foreground">{brl(preview.totalAmount)}</strong>
                    </p>
                  </div>
                )}
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    setImportOpen(false);
                    setPreview(null);
                  }}
                >
                  Cancelar
                </Button>
                <Button disabled={!preview || preview.validRows.length === 0} onClick={confirmImport}>
                  Confirmar Importação
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      }
    >
      <section className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex flex-wrap items-center gap-2">
          {clientAccounts.length === 0 ? (
            <p className="text-xs text-muted-foreground py-1">
              Nenhuma conta bancária cadastrada. Clique em <strong>"+ Nova Conta Bancária"</strong> para iniciar.
            </p>
          ) : (
            clientAccounts.map((acc) => (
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
            ))
          )}
        </div>
      </section>

      <div className="space-y-4 pt-2">
        {filteredLines.length === 0 ? (
          <div className="panel p-12 text-center text-sm text-muted-foreground space-y-3">
            <CheckCheck className="mx-auto size-9 text-muted-foreground/50" />
            <p className="font-semibold text-foreground">Nenhum extrato pendente para {client.name}.</p>
            <p className="text-xs max-w-sm mx-auto">
              A conciliação deste cliente está zerada. Clique em <strong>"Importar Extrato"</strong> para carregar
              arquivos OFX, CSV ou PDF.
            </p>
            <Button size="sm" onClick={() => setImportOpen(true)}>
              <FileUp className="size-4" /> Importar Extrato Agora
            </Button>
          </div>
        ) : (
          filteredLines.map((line) => {
            const isNegative = line.amount < 0;

            return (
              <div
                key={line.id}
                className="panel overflow-hidden border border-border/80 bg-card p-4 transition-all hover:border-primary/40 shadow-sm"
              >
                <div className="grid gap-4 lg:grid-cols-[minmax(0,18rem)_1fr]">
                  <div className="flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-border/60 pb-3 lg:pb-0 lg:pr-4">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-muted-foreground">📅 {dateBR(line.date)}</span>
                        <span
                          className={`num text-base font-bold flex items-center gap-1 ${isNegative ? "text-destructive" : "text-success"}`}
                        >
                          {isNegative ? <ArrowDown className="size-4" /> : <ArrowUp className="size-4" />}
                          {brl(Math.abs(line.amount))}
                        </span>
                      </div>
                      <p className="mt-2 text-sm font-semibold text-foreground">{line.description}</p>
                    </div>
                    <div className="mt-4 flex items-center justify-between pt-2">
                      <span className="text-[11px] text-muted-foreground font-mono">{line.account}</span>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-destructive hover:bg-destructive/10"
                        onClick={() => handleIgnoreLine(line.id)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-2">
                    <p className="text-xs text-muted-foreground">
                      Classifique ou confirme a correspondência deste lançamento.
                    </p>
                    <Button size="sm" onClick={() => handleConfirmReconciliation(line)}>
                      <Check className="size-3.5 mr-1" /> Conciliar
                    </Button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </AppShell>
  );
}
