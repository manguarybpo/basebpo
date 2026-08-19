import { useState, useMemo, useRef } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCheck,
  ClipboardPaste,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileUp,
  Filter,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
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
import { Textarea } from "@/components/ui/textarea";
import { useActiveClient } from "@/context/client-context";
import { bankLines as mockBankLines } from "@/lib/mock-data";
import { brl, dateBR } from "@/lib/format";

export const Route = createFileRoute("/conciliacao")({
  head: () => ({
    meta: [
      { title: "Conciliação Bancária — BPO Flow" },
      {
        name: "description",
        content: "Conciliação bancária multi-banco com suporte a OFX, CSV e criação rápida.",
      },
    ],
  }),
  component: ConciliacaoPage,
});

export function ConciliacaoPage() {
  const { client } = useActiveClient();
  const [bankLines, setBankLines] = useState(mockBankLines.filter((b) => b.clientId === client.id));
  const [selectedId, setSelectedId] = useState<string | null>(bankLines[0]?.id || null);
  const [search, setSearch] = useState("");
  const [pasteText, setPasteText] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Formulário in-line de criação rápida
  const [quickCategory, setQuickCategory] = useState("Utilidades");
  const [quickCounterparty, setQuickCounterparty] = useState("");
  const [quickCostCenter, setQuickCostCenter] = useState("Geral");

  const selectedLine = useMemo(() => bankLines.find((b) => b.id === selectedId), [bankLines, selectedId]);

  const filteredLines = useMemo(() => {
    return bankLines.filter((b) => b.description.toLowerCase().includes(search.toLowerCase()));
  }, [bankLines, search]);

  const handleReconcileMatch = (lineId: string) => {
    setBankLines((prev) => prev.filter((b) => b.id !== lineId));
    toast.success("Transação conciliada com sucesso!");
    const remaining = bankLines.filter((b) => b.id !== lineId);
    setSelectedId(remaining[0]?.id || null);
  };

  const handleQuickCreateAndReconcile = () => {
    if (!selectedLine) return;
    toast.success(`Lançamento cadastrado e conciliado em "${quickCategory}"!`);
    handleReconcileMatch(selectedLine.id);
  };

  const handleInternalTransfer = () => {
    if (!selectedLine) return;
    toast.success("Conciliado como Transferência Própria entre Contas!");
    handleReconcileMatch(selectedLine.id);
  };

  const handleAutoReconcileAll = () => {
    const count = bankLines.filter((b) => b.suggestion || b.kind === "rule").length;
    if (count === 0) {
      toast.info("Nenhuma correspondência exata encontrada para auto-conciliação.");
      return;
    }
    setBankLines((prev) => prev.filter((b) => !b.suggestion && b.kind !== "rule"));
    toast.success(`${count} lançamentos foram conciliados automaticamente!`);
  };

  // PARSER UNIVERSAL INTELIGENTE (OFX, CSV COM MÚLTIPLAS COLUNAS E TXT)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (!content) return;

      const isOfx = file.name.toLowerCase().endsWith(".ofx") || content.includes("<OFX>");
      const parsedItems = isOfx ? parseOfxContent(content) : parseSmartCsvContent(content);

      if (parsedItems.length === 0) {
        toast.error("Nenhuma transação válida encontrada no arquivo.");
        return;
      }

      setBankLines((prev) => [...parsedItems, ...prev]);
      toast.success(`${parsedItems.length} transações importadas de "${file.name}"!`);
      setImportOpen(false);
      setSelectedId(parsedItems[0]?.id || null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    };

    reader.readAsText(file, "ISO-8859-1");
  };

  const parseOfxContent = (text: string) => {
    const chunks = text.split(/<STMTTRN>/i).slice(1);
    return chunks.map((chunk, idx) => {
      const getTag = (tag: string) => {
        const match = chunk.match(new RegExp(`<${tag}>([^<\\r\\n]*)`, "i"));
        return match && match ? match.trim() : "";
      };

      const dtPosted = getTag("DTPOSTED");
      const year = dtPosted.slice(0, 4);
      const month = dtPosted.slice(4, 6);
      const day = dtPosted.slice(6, 8);
      const formattedDate = year && month && day ? `${year}-${month}-${day}` : new Date().toISOString().slice(0, 10);

      const rawAmount = getTag("TRNAMT").replace(",", ".");
      const memo = getTag("MEMO") || getTag("NAME") || "Transação Bancária";

      return {
        id: `ofx-${Date.now()}-${idx}`,
        clientId: client.id,
        date: formattedDate,
        description: memo.replace(/\s+/g, " "),
        amount: Number(rawAmount) || 0,
        kind: "manual" as const,
      };
    });
  };

  const parseSmartCsvContent = (text: string) => {
    const lines = text
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return [];

    const firstLine = lines[0] || "";
    const delim = firstLine.includes(";") ? ";" : firstLine.includes("\t") ? "\t" : ",";
    const headers = firstLine.split(delim).map((h) => h.toLowerCase().trim());

    // Localiza os índices corretos das colunas dinamicamente
    let dateIdx = headers.findIndex((h) => h.includes("data") || h.includes("date") || h.includes("dtposted"));
    let descIdx = headers.findIndex((h) => h.includes("descri") || h.includes("memo") || h.includes("hist"));
    let valIdx = headers.findIndex((h) => h.includes("valor") || h.includes("amount") || h.includes("trnamt"));
    let bankIdx = headers.findIndex((h) => h.includes("banco") || h.includes("institui"));

    const hasHeader = dateIdx !== -1 || descIdx !== -1 || valIdx !== -1;
    if (!hasHeader) {
      dateIdx = 0;
      descIdx = 1;
      valIdx = 2;
    }

    const dataLines = hasHeader ? lines.slice(1) : lines;

    return dataLines
      .map((line, idx) => {
        const parts = line.split(delim);
        const rawDate = parts[dateIdx !== -1 ? dateIdx : 0]?.trim() || "";
        let desc = parts[descIdx !== -1 ? descIdx : 1]?.trim() || "Lançamento de Extrato";
        const bankName = bankIdx !== -1 ? parts[bankIdx]?.trim() : "";

        if (bankName && !desc.toLowerCase().includes(bankName.toLowerCase())) {
          desc = `${bankName} - ${desc}`;
        }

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
          description: desc.replace(/^"|"$/g, ""),
          amount,
          kind: "manual" as const,
        };
      })
      .filter((item) => item.amount !== 0 || item.description !== "Lançamento de Extrato");
  };

  const downloadTemplateCsv = () => {
    const csvContent =
      "Data;Descrição;Favorecido;Categoria;Valor;Tipo;Status\n" +
      "10/08/2026;Honorários BPO Financeiro;Carvalho Silva Advocacia;Receita Operacional;1800,00;Receber;Aberto\n" +
      "15/08/2026;Conta de Energia;Energisa Tocantins;Utilidades;-300,00;Pagar;Aberto\n" +
      "21/08/2026;Internet Fibra;Pronto Fibra Ltda;Comunicação;-119,90;Pagar;Aberto";

    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Modelo_Planilha_Importacao_BPO.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.success("Download da planilha modelo iniciado!");
  };

  return (
    <AppShell
      title="Conciliação Bancária & Importador Universal"
      subtitle={`Importação de OFX, Planilhas e Extratos · Cliente: ${client.name}`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={downloadTemplateCsv}>
            <Download className="size-4" /> Baixar Planilha Modelo (.csv)
          </Button>

          <Dialog open={importOpen} onOpenChange={setImportOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <FileUp className="size-4" /> Importar Extrato (OFX / CSV / Colar)
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Importador Universal de Extratos</DialogTitle>
                <DialogDescription>
                  Selecione um arquivo <strong>.OFX</strong>, <strong>.CSV</strong> ou cole os lançamentos do Excel.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-3">
                {/* Upload de Arquivo com Área de Clique Total */}
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="cursor-pointer rounded-lg border-2 border-dashed border-primary/40 bg-primary/5 p-6 text-center hover:bg-primary/10 transition-colors"
                >
                  <FileCode2 className="mx-auto size-9 text-primary mb-2" />
                  <p className="font-semibold text-sm text-primary">
                    Clique aqui para selecionar o arquivo (.OFX, .CSV, .TXT)
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Compatível com Banco Inter, Nubank, Mercado Pago, BB, Sicredi e Planilhas
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".ofx,.csv,.txt"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                </div>

                {/* Paste Zone */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Ou cole linhas copiadas do Excel (Paste Zone):</Label>
                  <Textarea
                    placeholder={`10/08/2026;Pix Recebido - Honorários;1800,00\n15/08/2026;Energisa Tocantins;-150,00`}
                    rows={4}
                    value={pasteText}
                    onChange={(e) => setPasteText(e.target.value)}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setImportOpen(false)}>
                  Cancelar
                </Button>
                <Button
                  onClick={() => {
                    const parsed = parseSmartCsvContent(pasteText);
                    if (parsed.length) {
                      setBankLines((prev) => [...parsed, ...prev]);
                      toast.success(`${parsed.length} linhas importadas com sucesso!`);
                      setImportOpen(false);
                      setPasteText("");
                      setSelectedId(parsed[0]?.id || null);
                    } else {
                      toast.error("Cole ao menos uma linha válida com data e valor.");
                    }
                  }}
                >
                  Processar Linhas Coladas
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Button onClick={handleAutoReconcileAll}>
            <Sparkles className="size-4" /> Auto-conciliar Tudo
          </Button>
        </div>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        {/* COLUNA ESQUERDA: LISTA DO EXTRATO BANCÁRIO */}
        <div className="panel space-y-4 p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar por descrição ou favorecido..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Badge variant="outline" className="border-primary/40 text-primary">
              {filteredLines.length} pendentes
            </Badge>
          </div>

          <div className="divide-y divide-border overflow-hidden rounded-md border border-border">
            {filteredLines.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                Nenhum extrato pendente para conciliar.
              </div>
            ) : (
              filteredLines.map((line) => {
                const isSelected = line.id === selectedId;
                return (
                  <button
                    key={line.id}
                    type="button"
                    onClick={() => setSelectedId(line.id)}
                    className={`flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-secondary/50 ${
                      isSelected ? "border-l-4 border-primary bg-secondary/60" : ""
                    }`}
                  >
                    <span
                      className={`rounded-full p-2 ${
                        line.amount > 0 ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"
                      }`}
                    >
                      {line.amount > 0 ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{line.description}</p>
                      <p className="text-xs text-muted-foreground">{dateBR(line.date)}</p>
                    </div>
                    <div className="text-right">
                      <p className={`num text-sm font-bold ${line.amount > 0 ? "text-success" : ""}`}>
                        {brl(line.amount)}
                      </p>
                      {line.suggestion && (
                        <span className="text-[10px] font-semibold text-primary">
                          Match {line.suggestion.confidence}%
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* COLUNA DIREITA: PAINEL DE AÇÃO E CADASTRO RÁPIDO */}
        <div className="panel space-y-6 p-5">
          {selectedLine ? (
            <>
              <header className="border-b border-border pb-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Transação Selecionada
                </p>
                <h3 className="mt-1 text-lg font-bold">{selectedLine.description}</h3>
                <div className="mt-2 flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Data: {dateBR(selectedLine.date)}</span>
                  <span className="num text-base font-bold">{brl(selectedLine.amount)}</span>
                </div>
              </header>

              {/* OPÇÃO 1: MATCH COM LANÇAMENTO EXISTENTE */}
              {selectedLine.suggestion ? (
                <div className="space-y-3 rounded-lg border border-primary/40 bg-primary/5 p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                    <Sparkles className="size-4" /> Sugestão de Correspondência
                  </div>
                  <p className="text-sm">
                    <strong>{selectedLine.suggestion.description}</strong> — {brl(selectedLine.suggestion.amount)}
                  </p>
                  <Button className="w-full" onClick={() => handleReconcileMatch(selectedLine.id)}>
                    <CheckCheck className="size-4" /> Confirmar Conciliação (1-Clique)
                  </Button>
                </div>
              ) : null}

              {/* OPÇÃO 2: TRANSFERÊNCIA ENTRE CONTAS */}
              <div className="space-y-2 rounded-lg border border-border bg-secondary/30 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Transferência Interna
                </p>
                <p className="text-xs text-muted-foreground">
                  Movimentação Pix entre contas do mesmo titular (não gera receita nem despesa).
                </p>
                <Button variant="outline" className="w-full" onClick={handleInternalTransfer}>
                  <RefreshCw className="size-4" /> Conciliar como Transferência Própria
                </Button>
              </div>

              {/* OPÇÃO 3: FORMULÁRIO IN-LINE DE CRIAÇÃO RÁPIDA */}
              <div className="space-y-3 rounded-lg border border-border p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Criar e Categorizar Lançamento
                </p>
                <div className="space-y-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Categoria DRE</Label>
                    <Input
                      value={quickCategory}
                      onChange={(e) => setQuickCategory(e.target.value)}
                      placeholder="Ex: Energia elétrica, Honorários..."
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Favorecido / Fornecedor</Label>
                    <Input
                      value={quickCounterparty}
                      onChange={(e) => setQuickCounterparty(e.target.value)}
                      placeholder="Ex: Energisa, BRK, Advocacia..."
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Centro de Custo / Safra</Label>
                    <Input
                      value={quickCostCenter}
                      onChange={(e) => setQuickCostCenter(e.target.value)}
                      placeholder="Ex: Safra 25/26, Administrativo..."
                    />
                  </div>
                  <Button className="w-full" onClick={handleQuickCreateAndReconcile}>
                    <Plus className="size-4" /> Criar Lançamento e Conciliar
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-sm text-muted-foreground">
              Selecione uma transação ao lado para conciliar.
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
