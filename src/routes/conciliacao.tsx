import { useState, useMemo, useRef } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowDownLeft,
  ArrowUp,
  ArrowUpRight,
  Building2,
  Check,
  CheckCheck,
  ClipboardPaste,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
  FileUp,
  Landmark,
  MessageSquare,
  Paperclip,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Split,
  Trash2,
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
import { bankLines as mockBankLines } from "@/lib/mock-data";
import { brl, dateBR } from "@/lib/format";

export const Route = createFileRoute("/conciliacao")({
  head: () => ({
    meta: [
      { title: "Conciliação Bancária — BPO Flow" },
      {
        name: "description",
        content: "Conciliação bancária inteligente por banco e conta com criação in-line.",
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

export function ConciliacaoPage() {
  const { client } = useActiveClient();

  // Contas bancárias do cliente ativo
  const clientAccounts: BankAccount[] = useMemo(
    () => [
      {
        id: "inter",
        bankName: "Banco Inter",
        code: "0077",
        agency: "0001-9",
        account: "39323988-8",
        color: "text-amber-500",
      },
      {
        id: "mercadopago",
        bankName: "Mercado Pago",
        code: "0323",
        agency: "0001",
        account: "4921647998-1",
        color: "text-sky-500",
      },
      {
        id: "nubank",
        bankName: "Nubank",
        code: "0260",
        agency: "0001",
        account: "30379642-0",
        color: "text-purple-500",
      },
    ],
    [],
  );

  const [activeAccountId, setActiveAccountId] = useState<string>("inter");
  const [bankLines, setBankLines] = useState(mockBankLines.filter((b) => b.clientId === client.id));
  const [search, setSearch] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Estados dos formulários de cada linha de extrato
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
        [field]: value,
      },
    }));
  };

  const handleConfirmReconciliation = (line: (typeof bankLines)[0]) => {
    const data = formData[line.id] || {
      tipo: line.amount < 0 ? "Pagamento" : "Recebimento",
      nome: "Favorecido",
      descricao: line.description,
      categoria: "Utilidades",
      centroCusto: "Geral",
    };

    setBankLines((prev) => prev.filter((b) => b.id !== line.id));
    toast.success(`Transação de ${brl(Math.abs(line.amount))} conciliada com sucesso!`);
  };

  const handleIgnoreLine = (lineId: string) => {
    setBankLines((prev) => prev.filter((b) => b.id !== lineId));
    toast.info("Lançamento desconsiderado da conciliação.");
  };

  const handleSendNoteToCounter = (lineId: string) => {
    toast.success("Mensagem/Pendência encaminhada para o cliente!");
  };

  // PARSER DE ARQUIVOS (OFX, CSV E TXT)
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
      toast.success(`${parsedItems.length} transações importadas para ${activeAccount.bankName}!`);
      setImportOpen(false);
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

    let dateIdx = headers.findIndex((h) => h.includes("data") || h.includes("date") || h.includes("dtposted"));
    let descIdx = headers.findIndex((h) => h.includes("descri") || h.includes("memo") || h.includes("hist"));
    let valIdx = headers.findIndex((h) => h.includes("valor") || h.includes("amount") || h.includes("trnamt"));

    const hasHeader = dateIdx !== -1 || descIdx !== -1 || valIdx !== -1;
    const dataLines = hasHeader ? lines.slice(1) : lines;

    return dataLines.map((line, idx) => {
      const parts = line.split(delim);
      const rawDate = parts[dateIdx !== -1 ? dateIdx : 0]?.trim() || "";
      const desc = parts[descIdx !== -1 ? descIdx : 1]?.trim() || "Lançamento de Extrato";
      const rawVal = parts[valIdx !== -1 ? valIdx : parts.length - 1]?.trim() || "0";
      const cleanVal = rawVal.replace("R$", "").replace(/\s/g, "").replace(/\./g, "").replace(",", ".");

      const formattedDate = rawDate.includes("/")
        ? rawDate.split("/").reverse().join("-")
        : rawDate || new Date().toISOString().slice(0, 10);

      return {
        id: `csv-${Date.now()}-${idx}`,
        clientId: client.id,
        date: formattedDate,
        description: desc.replace(/^"|"$/g, ""),
        amount: Number(cleanVal) || 0,
        kind: "manual" as const,
      };
    });
  };

  return (
    <AppShell
      title="Conciliação Bancária"
      subtitle={`Confronto de extratos e lançamentos · Cliente: ${client.name}`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Dialog open={importOpen} onOpenChange={setImportOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <FileUp className="size-4" /> Importar Extrato ({activeAccount.bankName})
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Importar Extrato para {activeAccount.bankName}</DialogTitle>
                <DialogDescription>
                  Selecione o arquivo <strong>.OFX</strong>, <strong>.CSV</strong> ou cole os lançamentos do Excel.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-3">
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="cursor-pointer rounded-lg border-2 border-dashed border-primary/40 bg-primary/5 p-6 text-center hover:bg-primary/10 transition-colors"
                >
                  <FileCode2 className="mx-auto size-9 text-primary mb-2" />
                  <p className="font-semibold text-sm text-primary">
                    Clique aqui para selecionar o arquivo (.OFX, .CSV, .TXT)
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Conta: {activeAccount.agency} / {activeAccount.account}
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".ofx,.csv,.txt"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Ou cole linhas copiadas do Excel (Paste Zone):</Label>
                  <Textarea
                    placeholder={`14/08/2026;PIX EMIT.OUTRA IF Pagamento Pix;-6015,91`}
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
                      toast.success(`${parsed.length} lançamentos importados com sucesso!`);
                      setImportOpen(false);
                      setPasteText("");
                    }
                  }}
                >
                  Processar Linhas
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
      {/* 1. SELETOR DE CONTAS BANCÁRIAS NO TOPO (DIVISÃO POR BANCO DO CLIENTE) */}
      <section className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex flex-wrap items-center gap-2">
          {clientAccounts.map((acc) => {
            const isSelected = acc.id === activeAccountId;
            const count = filteredLines.length; // Contagem associada à conta

            return (
              <button
                key={acc.id}
                type="button"
                onClick={() => setActiveAccountId(acc.id)}
                className={`flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-xs font-medium transition-all ${
                  isSelected
                    ? "border-primary bg-primary/10 text-primary font-bold shadow-sm"
                    : "border-border bg-card text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                }`}
              >
                <Landmark className={`size-4 ${acc.color}`} />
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

      {/* 2. LISTA DE LANÇAMENTOS DO EXTRATO (EXATAMENTE COMO NO BENCHMARK DA IMAGEM) */}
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
            };

            const isNegative = line.amount < 0;

            return (
              <div
                key={line.id}
                className="panel overflow-hidden border border-border/80 bg-card transition-all hover:border-primary/40 shadow-sm"
              >
                <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,18rem)_1fr]">
                  {/* LADO ESQUERDO: DADOS BRUTOS DO EXTRATO BANCÁRIO */}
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

                  {/* LADO DIREITO: AS 4 ABAS DE AÇÃO (SUGESTÃO / NOVA TRANSAÇÃO / BUSCAR / INFORME) */}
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

                      {/* ABA 1: SUGESTÃO */}
                      <TabsContent value="sugestao" className="mt-3 space-y-3">
                        {line.suggestion ? (
                          <div className="flex items-center justify-between rounded-lg border border-primary/30 bg-primary/5 p-3 text-xs">
                            <div>
                              <p className="font-semibold text-primary">
                                Match Encontrado ({line.suggestion.confidence}%)
                              </p>
                              <p className="text-muted-foreground mt-0.5">{line.suggestion.description}</p>
                            </div>
                            <Button size="sm" onClick={() => handleConfirmReconciliation(line)}>
                              <Check className="size-3.5 mr-1" /> Confirmar Match
                            </Button>
                          </div>
                        ) : (
                          <p className="text-xs text-muted-foreground py-2">
                            Nenhum lançamento pré-cadastrado com este valor. Use a aba <strong>Nova transação</strong>{" "}
                            ao lado para categorizar na hora.
                          </p>
                        )}
                      </TabsContent>

                      {/* ABA 2: NOVA TRANSAÇÃO (IDÊNTICO AO PRINT) */}
                      <TabsContent value="nova" className="mt-3 space-y-2.5">
                        <div className="grid gap-2 sm:grid-cols-[8rem_1fr_auto]">
                          {/* Campo Tipo (Pagamento/Recebimento/Transferência) */}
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

                          {/* Campo Nome / Favorecido */}
                          <Input
                            placeholder="Nome / Fornecedor / Favorecido"
                            className="h-9 text-xs"
                            value={currentForm.nome}
                            onChange={(e) => handleFormChange(line.id, "nome", e.target.value)}
                          />

                          {/* Ícone de Anexo */}
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-9 px-2.5 text-muted-foreground hover:text-foreground"
                            title="Anexar comprovante / boleto"
                            onClick={() => toast.info("Selecione o comprovante para anexar ao lançamento.")}
                          >
                            <Paperclip className="size-4" />
                          </Button>
                        </div>

                        <div className="grid gap-2 sm:grid-cols-[1.5fr_1fr_1fr_auto]">
                          {/* Campo Descrição (Pré-preenchido com memo do extrato) */}
                          <Input
                            placeholder="Descrição"
                            className="h-9 text-xs"
                            value={currentForm.descricao}
                            onChange={(e) => handleFormChange(line.id, "descricao", e.target.value)}
                          />

                          {/* Campo Categoria DRE */}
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

                          {/* Campo Centro de Custo / Safra */}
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

                          {/* Botão Azul OK */}
                          <Button
                            size="sm"
                            className="h-9 bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-4"
                            onClick={() => handleConfirmReconciliation(line)}
                          >
                            OK
                          </Button>
                        </div>

                        {/* Link de Agendamento Detalhado */}
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => toast.info("Abrindo formulário de agendamento parcelado e detalhado...")}
                            className="flex items-center gap-1.5 text-xs text-primary hover:underline font-medium"
                          >
                            <Pencil className="size-3" /> Criar agendamento detalhado
                          </button>
                        </div>
                      </TabsContent>

                      {/* ABA 3: BUSCAR / CRIAR VÁRIOS */}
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

                      {/* ABA 4: INFORME AO CONTADOR / CLIENTE */}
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
                            <Button size="sm" variant="secondary" onClick={() => handleSendNoteToCounter(line.id)}>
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
