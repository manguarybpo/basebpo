import { useState, useMemo, useRef } from "react";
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
import { bankLines as initialMockLines, entries, type BankLine } from "@/lib/mock-data";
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

type BankAccount = {
  id: string;
  bankName: string;
  code: string;
  agency: string;
  account: string;
  color: string;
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

// Extração segura de tags OFX por substring (sem regex quebrável)
function getOfxTagValue(chunk: string, tag: string): string {
  const openTag = `<${tag}>`;
  const idx = chunk.toUpperCase().indexOf(openTag.toUpperCase());
  if (idx === -1) return "";
  const sub = chunk.slice(idx + openTag.length);
  const endIdx = sub.indexOf("<");
  const raw = endIdx === -1 ? sub : sub.slice(0, endIdx);
  return raw.replace(/[\r\n]+/g, " ").trim();
}

export function ConciliacaoPage() {
  const { client } = useActiveClient();

  const clientAccounts: BankAccount[] = useMemo(
    () => [
      {
        id: "inter-cc",
        bankName: "Banco Inter (C/C)",
        code: "0077",
        agency: "0001-9",
        account: "39323988-8",
        color: "text-amber-500",
      },
      {
        id: "inter-lci",
        bankName: "Inter (LCI IPCA Mensal)",
        code: "0077",
        agency: "0001-9",
        account: "39323988-8/LCI",
        color: "text-amber-600",
      },
      {
        id: "mp-carteira",
        bankName: "Mercado Pago (Carteira)",
        code: "0323",
        agency: "0001",
        account: "4921647998-1",
        color: "text-sky-500",
      },
      {
        id: "nu-conta",
        bankName: "Nubank (NuConta)",
        code: "0260",
        agency: "0001",
        account: "30379642-0",
        color: "text-purple-500",
      },
      {
        id: "nu-caixinha",
        bankName: "Nubank (Caixinhas RDB)",
        code: "0260",
        agency: "0001",
        account: "30379642-0/RDB",
        color: "text-purple-600",
      },
    ],
    [],
  );

  const [activeAccountId, setActiveAccountId] = useState<string>("inter-cc");
  const [bankLines, setBankLines] = useState<BankLine[]>(initialMockLines.filter((b) => b.clientId === client.id));

  const [search, setSearch] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [preview, setPreview] = useState<ValidationPreview | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [importHistory, setImportHistory] = useState<ImportBatch[]>([
    {
      id: "batch-1",
      filename: "Extrato_Banco_Inter_2026.ofx",
      bankAccount: "Banco Inter (C/C)",
      importedAt: "19/08/2026 10:15",
      count: 11,
      totalAmount: 144.6,
    },
    {
      id: "batch-2",
      filename: "Extrato_MercadoPago_2026.pdf",
      bankAccount: "Mercado Pago (Carteira)",
      importedAt: "19/08/2026 10:20",
      count: 139,
      totalAmount: 8679.51,
    },
    {
      id: "batch-3",
      filename: "Extrato_Nubank_2026.pdf",
      bankAccount: "Nubank (NuConta)",
      importedAt: "19/08/2026 10:25",
      count: 122,
      totalAmount: 1438.04,
    },
  ]);

  const [actionTabs, setActionTabs] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState<
    Record<
      string,
      {
        tipo: string;
        nome: string;
        descricao: string;
        categoria: string;
        centroCusto: string;
        notaContador: string;
        attachmentName?: string;
      }
    >
  >({});

  const activeAccount = clientAccounts.find((a) => a.id === activeAccountId) || clientAccounts[0]!;

  const filteredLines = useMemo(() => {
    return bankLines.filter((b) => b.description.toLowerCase().includes(search.toLowerCase()));
  }, [bankLines, search]);

  const handleFormChange = (lineId: string, field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [lineId]: {
        tipo: prev[lineId]?.tipo || "Pagamento",
        nome: prev[lineId]?.nome || "",
        descricao: prev[lineId]?.descricao || "",
        categoria: prev[lineId]?.categoria || "Utilidades",
        centroCusto: prev[lineId]?.centroCusto || "Geral",
        notaContador: prev[lineId]?.notaContador || "",
        ...prev[lineId],
        [field]: value,
      },
    }));
  };

  const handleConfirmReconciliation = (line: BankLine) => {
    setBankLines((prev) => prev.filter((b) => b.id !== line.id));
    toast.success(`Transação de ${brl(Math.abs(line.amount))} conciliada com sucesso!`);
  };

  const handleIgnoreLine = (lineId: string) => {
    setBankLines((prev) => prev.filter((b) => b.id !== lineId));
    toast.info("Lançamento desconsiderado da conciliação.");
  };

  // Validador de CSV e Texto com Auto-Mapeamento de Colunas
  const validateAndParseCsv = (text: string): ValidationPreview => {
    const lines = text
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const errors: string[] = [];
    if (lines.length === 0) {
      return { validRows: [], errors: ["O arquivo está vazio."], totalAmount: 0 };
    }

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

        const matchEntry = entries.find((e) => Math.abs(e.amount - Math.abs(amount)) < 0.01);

        return {
          id: `csv-${Date.now()}-${idx}`,
          clientId: client.id,
          date: formattedDate || new Date().toISOString().slice(0, 10),
          description: desc.replace(/^"+|"+$/g, ""),
          amount,
          account: activeAccount.bankName,
          kind: matchEntry ? "match" : "manual",
          ...(matchEntry
            ? {
                suggestion: {
                  entryId: matchEntry.id,
                  label: matchEntry.description,
                  confidence: 95,
                },
              }
            : {}),
        };
      })
      .filter((r) => r.amount !== 0);

    const totalAmount = validRows.reduce((acc, r) => acc + Math.abs(r.amount), 0);
    return { validRows, errors, totalAmount };
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isOfx = file.name.toLowerCase().endsWith(".ofx");

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (!content) return;

      if (isOfx || content.includes("<OFX>")) {
        const parsed = parseOfxContent(content);
        setPreview({ validRows: parsed, errors: [], totalAmount: parsed.reduce((a, b) => a + Math.abs(b.amount), 0) });
      } else {
        const valRes = validateAndParseCsv(content);
        setPreview(valRes);
      }
    };
    reader.readAsText(file, "ISO-8859-1");
  };

  const parseOfxContent = (text: string): BankLine[] => {
    const chunks = text.split(/<STMTTRN>/i).slice(1);
    return chunks.map((chunk, idx) => {
      const dtPosted = getOfxTagValue(chunk, "DTPOSTED");
      const year = dtPosted.slice(0, 4);
      const month = dtPosted.slice(4, 6);
      const day = dtPosted.slice(6, 8);
      const formattedDate = year && month && day ? `${year}-${month}-${day}` : new Date().toISOString().slice(0, 10);
      const rawAmount = getOfxTagValue(chunk, "TRNAMT").replace(",", ".");
      const memo = getOfxTagValue(chunk, "MEMO") || getOfxTagValue(chunk, "NAME") || "Transação Bancária";
      const amount = Number(rawAmount) || 0;

      const matchEntry = entries.find((e) => Math.abs(e.amount - Math.abs(amount)) < 0.01);

      return {
        id: `ofx-${Date.now()}-${idx}`,
        clientId: client.id,
        date: formattedDate,
        description: memo.replace(/\s+/g, " "),
        amount,
        account: activeAccount.bankName,
        kind: matchEntry ? "match" : "manual",
        ...(matchEntry
          ? {
              suggestion: {
                entryId: matchEntry.id,
                label: matchEntry.description,
                confidence: 95,
              },
            }
          : {}),
      };
    });
  };

  const confirmImport = () => {
    if (!preview || preview.validRows.length === 0) return;
    setBankLines((prev) => [...preview.validRows, ...prev]);

    const newBatch: ImportBatch = {
      id: `batch-${Date.now()}`,
      filename: `Importação_${activeAccount.bankName}.csv`,
      bankAccount: activeAccount.bankName,
      importedAt: `${dateBR(new Date().toISOString().slice(0, 10))} ${new Date().toLocaleTimeString().slice(0, 5)}`,
      count: preview.validRows.length,
      totalAmount: preview.totalAmount,
    };
    setImportHistory((prev) => [newBatch, ...prev]);

    toast.success(`${preview.validRows.length} lançamentos validados e importados com sucesso!`);
    setPreview(null);
    setImportOpen(false);
    setPasteText("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const downloadTemplateCsv = () => {
    const csvContent =
      "Data;Descrição;Favorecido;Categoria;Valor;Tipo;Conta\n" +
      "10/08/2026;Honorários BPO Financeiro;Carvalho Silva Advocacia;Receita Operacional;1800,00;Receber;Banco Inter (C/C)\n" +
      "15/08/2026;Conta de Energia;Energisa Tocantins;Utilidades;-300,00;Pagar;Banco Inter (C/C)\n" +
      "21/08/2026;Internet Fibra;Pronto Fibra Ltda;Comunicação;-119,90;Pagar;Mercado Pago";

    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Modelo_Importacao_Conciliacao_BPO.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.success("Download da planilha modelo iniciado!");
  };

  return (
    <AppShell
      title="Conciliação Bancária & Importador Universal"
      subtitle={`Extratos, contas e aplicações de ${client.name}`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={downloadTemplateCsv}>
            <Download className="size-4" /> Baixar Planilha Modelo (.csv)
          </Button>

          <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <History className="size-4" /> Histórico ({importHistory.length})
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-xl">
              <DialogHeader>
                <DialogTitle>Histórico de Importações</DialogTitle>
                <DialogDescription>
                  Lotes importados para a conta. Você pode apagar lotes antigos se desejar.
                </DialogDescription>
              </DialogHeader>
              <div className="divide-y divide-border py-2 max-h-72 overflow-y-auto">
                {importHistory.map((batch) => (
                  <div key={batch.id} className="flex items-center justify-between py-3 text-xs">
                    <div>
                      <p className="font-semibold text-foreground text-sm">{batch.filename}</p>
                      <p className="text-muted-foreground mt-0.5">
                        {batch.bankAccount} · {batch.importedAt} ·{" "}
                        <strong className="text-primary">{batch.count} lançamentos</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="num font-bold text-foreground">{brl(batch.totalAmount)}</span>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive hover:bg-destructive/10 h-8 px-2"
                        onClick={() => {
                          setImportHistory((prev) => prev.filter((b) => b.id !== batch.id));
                          toast.success("Lote removido do histórico.");
                        }}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={importOpen} onOpenChange={setImportOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white">
                <FileUp className="size-4" /> Importar Extrato (PDF/OFX/CSV)
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Importador de Extrato — {activeAccount.bankName}</DialogTitle>
                <DialogDescription>Validação automática de colunas antes de incluir no extrato.</DialogDescription>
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
                        const content = ev.target?.result as string;
                        if (content) setPreview(validateAndParseCsv(content));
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
                  <p className="font-bold text-sm text-foreground">Arraste o arquivo PDF, OFX ou CSV aqui</p>
                  <p className="text-xs text-muted-foreground mt-1">ou clique para procurar no seu computador</p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.ofx,.csv,.txt"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Ou cole linhas copiadas do Excel (Paste Zone):</Label>
                  <Textarea
                    placeholder="14/08/2026;PIX EMIT.OUTRA IF Pagamento Pix;-6015,91"
                    rows={3}
                    value={pasteText}
                    onChange={(e) => {
                      setPasteText(e.target.value);
                      if (e.target.value.trim()) setPreview(validateAndParseCsv(e.target.value));
                    }}
                  />
                </div>

                {preview && (
                  <div className="rounded-lg border border-border bg-secondary/40 p-3 space-y-2 text-xs">
                    <p className="font-semibold text-foreground flex items-center justify-between">
                      <span>Resultado da Validação:</span>
                      <Badge variant={preview.errors.length ? "destructive" : "default"}>
                        {preview.errors.length ? "Inconsistente" : "Válido"}
                      </Badge>
                    </p>
                    <p className="text-muted-foreground">
                      <strong>{preview.validRows.length}</strong> transações válidas identificadas · Total:{" "}
                      <strong className="text-foreground">{brl(preview.totalAmount)}</strong>
                    </p>
                    {preview.errors.length > 0 && (
                      <ul className="text-destructive text-[11px] list-disc pl-4 space-y-0.5">
                        {preview.errors.map((err, i) => (
                          <li key={i}>{err}</li>
                        ))}
                      </ul>
                    )}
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
                  Confirmar e Importar ({preview?.validRows.length || 0})
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Button
            size="sm"
            onClick={() => {
              setBankLines((prev) => prev.filter((b) => !b.suggestion));
              toast.success("Sugestões automáticas conciliadas!");
            }}
          >
            <Sparkles className="size-4" /> Auto-conciliar Tudo
          </Button>
        </div>
      }
    >
      {/* 1. SELETOR DE CONTAS BANCÁRIAS E APLICAÇÕES */}
      <section className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex flex-wrap items-center gap-2">
          {clientAccounts.map((acc) => {
            const isSelected = acc.id === activeAccountId;
            const count = filteredLines.length;

            return (
              <button
                key={acc.id}
                type="button"
                onClick={() => setActiveAccountId(acc.id)}
                className={`flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-all ${
                  isSelected
                    ? "border-primary bg-primary/10 text-primary font-bold shadow-sm"
                    : "border-border bg-card text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                }`}
              >
                <Landmark className={`size-3.5 ${acc.color}`} />
                <span>{acc.bankName}</span>
                <span className="num text-[11px] opacity-70">({acc.account})</span>
                <Badge variant={isSelected ? "default" : "secondary"} className="ml-1 text-[10px] px-1.5 py-0">
                  {count}
                </Badge>
              </button>
            );
          })}
        </div>

        <div className="relative min-w-[14rem]">
          <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar lançamentos..."
            className="h-9 pl-8 text-xs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </section>

      {/* 2. LISTA DE LANÇAMENTOS DO EXTRATO COM AS 4 ABAS */}
      <div className="space-y-4">
        {filteredLines.length === 0 ? (
          <div className="panel p-12 text-center text-sm text-muted-foreground space-y-2">
            <CheckCheck className="mx-auto size-8 text-emerald-500" />
            <p className="font-semibold text-foreground">Extrato 100% conciliado para {activeAccount.bankName}!</p>
            <p className="text-xs">Nenhuma pendência encontrada nesta conta.</p>
          </div>
        ) : (
          filteredLines.map((line) => {
            const currentTab = actionTabs[line.id] || (line.suggestion ? "sugestao" : "nova");
            const currentForm = formData[line.id] || {
              tipo: line.amount < 0 ? "Pagamento" : "Recebimento",
              nome: "",
              descricao: line.description,
              categoria: "Insumos",
              centroCusto: "Geral",
              notaContador: "",
              attachmentName: undefined,
            };

            const isNegative = line.amount < 0;

            return (
              <div
                key={line.id}
                className="panel overflow-hidden border border-border/80 bg-card transition-all hover:border-primary/40 shadow-sm"
              >
                <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,18rem)_1fr]">
                  {/* LADO ESQUERDO: DADOS BRUTOS */}
                  <div className="flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-border/60 pb-3 lg:pb-0 lg:pr-4">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                          📅 {dateBR(line.date)}
                        </span>
                        <span
                          className={`num text-base font-bold flex items-center gap-1 ${
                            isNegative ? "text-destructive" : "text-success"
                          }`}
                        >
                          {isNegative ? <ArrowDown className="size-4" /> : <ArrowUp className="size-4" />}
                          {brl(Math.abs(line.amount))}
                        </span>
                      </div>

                      <p className="mt-2 text-sm font-semibold text-foreground leading-snug line-clamp-2">
                        {line.description}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between pt-2">
                      <span className="text-[11px] text-muted-foreground uppercase font-mono">
                        {activeAccount.bankName}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleIgnoreLine(line.id)}
                        className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                        title="Ignorar transação"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>

                  {/* LADO DIREITO: AS 4 ABAS */}
                  <div className="space-y-3">
                    <Tabs
                      value={currentTab}
                      onValueChange={(v) => setActionTabs((prev) => ({ ...prev, [line.id]: v }))}
                    >
                      <TabsList className="bg-secondary/50 p-0.5 h-8">
                        <TabsTrigger value="sugestao" className="text-xs py-1 px-3">
                          Sugestão {line.suggestion ? "✦" : ""}
                        </TabsTrigger>
                        <TabsTrigger value="nova" className="text-xs py-1 px-3">
                          Nova transação
                        </TabsTrigger>
                        <TabsTrigger value="buscar" className="text-xs py-1 px-3">
                          Buscar / Criar vários
                        </TabsTrigger>
                        <TabsTrigger value="informe" className="text-xs py-1 px-3">
                          Informe ao contador
                        </TabsTrigger>
                      </TabsList>

                      <TabsContent value="sugestao" className="mt-3 space-y-3">
                        {line.suggestion ? (
                          <div className="flex items-center justify-between rounded-lg border border-primary/30 bg-primary/5 p-3 text-xs">
                            <div>
                              <p className="font-semibold text-primary">
                                Match Encontrado ({line.suggestion.confidence}%)
                              </p>
                              <p className="text-muted-foreground mt-0.5">{line.suggestion.label}</p>
                            </div>
                            <Button size="sm" onClick={() => handleConfirmReconciliation(line)}>
                              <Check className="size-3.5 mr-1" /> Confirmar Match
                            </Button>
                          </div>
                        ) : (
                          <p className="text-xs text-muted-foreground py-2">
                            Nenhum lançamento com este valor. Use a aba <strong>Nova transação</strong> para categorizar
                            na hora.
                          </p>
                        )}
                      </TabsContent>

                      <TabsContent value="nova" className="mt-3 space-y-2.5">
                        <div className="grid gap-2 sm:grid-cols-[8rem_1fr_auto]">
                          <Select value={currentForm.tipo} onValueChange={(v) => handleFormChange(line.id, "tipo", v)}>
                            <SelectTrigger className="h-9 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Pagamento">Pagamento</SelectItem>
                              <SelectItem value="Recebimento">Recebimento</SelectItem>
                              <SelectItem value="Transferencia">Transferência</SelectItem>
                            </SelectContent>
                          </Select>

                          <Input
                            placeholder="Nome / Fornecedor / Favorecido"
                            className="h-9 text-xs"
                            value={currentForm.nome}
                            onChange={(e) => handleFormChange(line.id, "nome", e.target.value)}
                          />

                          <label className="cursor-pointer inline-flex items-center justify-center rounded-md border border-input bg-background px-2.5 h-9 text-muted-foreground hover:bg-secondary hover:text-foreground">
                            <Paperclip className="size-4" />
                            <input
                              type="file"
                              accept=".pdf,.png,.jpg,.jpeg,.xml"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) {
                                  handleFormChange(line.id, "attachmentName", f.name);
                                  toast.success(`Comprovante "${f.name}" anexado!`);
                                }
                              }}
                            />
                          </label>
                        </div>

                        {currentForm.attachmentName && (
                          <p className="text-[11px] text-emerald-600 flex items-center gap-1 font-medium">
                            <Paperclip className="size-3" /> Anexo: {currentForm.attachmentName}
                          </p>
                        )}

                        <div className="grid gap-2 sm:grid-cols-[1.5fr_1fr_1fr_auto]">
                          <Input
                            placeholder="Descrição"
                            className="h-9 text-xs"
                            value={currentForm.descricao}
                            onChange={(e) => handleFormChange(line.id, "descricao", e.target.value)}
                          />

                          <Select
                            value={currentForm.categoria}
                            onValueChange={(v) => handleFormChange(line.id, "categoria", v)}
                          >
                            <SelectTrigger className="h-9 text-xs">
                              <SelectValue placeholder="Categoria" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Insumos">Insumos & Defensivos</SelectItem>
                              <SelectItem value="Combustivel">Combustíveis</SelectItem>
                              <SelectItem value="Arrendamento">Arrendamento</SelectItem>
                              <SelectItem value="Utilidades">Utilidades (Água/Luz/Net)</SelectItem>
                              <SelectItem value="Honorarios">Honorários / BPO</SelectItem>
                              <SelectItem value="Tributos">Tributos & Impostos</SelectItem>
                              <SelectItem value="Pessoal">Pessoal & Salários</SelectItem>
                            </SelectContent>
                          </Select>

                          <Select
                            value={currentForm.centroCusto}
                            onValueChange={(v) => handleFormChange(line.id, "centroCusto", v)}
                          >
                            <SelectTrigger className="h-9 text-xs">
                              <SelectValue placeholder="Centro de custo" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Geral">Geral / Administrativo</SelectItem>
                              <SelectItem value="Safra 25/26 - Soja">Safra 25/26 - Soja</SelectItem>
                              <SelectItem value="Safra 25/26 - Milho">Safra 25/26 - Milho</SelectItem>
                              <SelectItem value="Pecuária">Pecuária / Retiro</SelectItem>
                              <SelectItem value="Sede">Sede / Fazenda</SelectItem>
                            </SelectContent>
                          </Select>

                          <Button
                            size="sm"
                            className="h-9 bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-4"
                            onClick={() => handleConfirmReconciliation(line)}
                          >
                            OK
                          </Button>
                        </div>

                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => toast.info("Formulário de agendamento detalhado aberto.")}
                            className="flex items-center gap-1.5 text-xs text-primary hover:underline font-medium"
                          >
                            <Pencil className="size-3" /> Criar agendamento detalhado
                          </button>
                        </div>
                      </TabsContent>

                      <TabsContent value="buscar" className="mt-3 space-y-2">
                        <div className="rounded-lg border border-border bg-secondary/20 p-3 text-xs space-y-2">
                          <p className="font-semibold text-foreground">Conciliação Múltipla / Split</p>
                          <p className="text-muted-foreground">
                            Vincule esta linha de {brl(Math.abs(line.amount))} a múltiplos títulos parciais ou divida
                            entre diferentes centros de custo.
                          </p>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => toast.success("Divisão configurada com sucesso!")}
                          >
                            <Split className="size-3.5 mr-1" /> Dividir Lançamento
                          </Button>
                        </div>
                      </TabsContent>

                      <TabsContent value="informe" className="mt-3 space-y-2">
                        <div className="space-y-2">
                          <Label className="text-xs">Mensagem / Solicitação de Comprovante para o Cliente:</Label>
                          <div className="flex gap-2">
                            <Input
                              placeholder="Ex: Favor enviar a nota fiscal referente a este pagamento Pix."
                              className="h-9 text-xs"
                              value={currentForm.notaContador}
                              onChange={(e) => handleFormChange(line.id, "notaContador", e.target.value)}
                            />
                            <Button size="sm" variant="secondary" onClick={() => toast.success("Mensagem enviada!")}>
                              Enviar
                            </Button>
                          </div>
                        </div>
                      </TabsContent>
                    </Tabs>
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
