import { useState, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCheck,
  ClipboardPaste,
  Filter,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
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
import { bankLines as mockBankLines, entries as mockEntries } from "@/lib/mock-data";
import { brl, dateBR } from "@/lib/format";

export const Route = createFileRoute("/conciliacao")({
  component: ConciliacaoPage,
});

export function ConciliacaoPage() {
  const { client } = useActiveClient();
  const [bankLines, setBankLines] = useState(mockBankLines.filter((b) => b.clientId === client.id));
  const [selectedId, setSelectedId] = useState<string | null>(bankLines[0]?.id || null);
  const [search, setSearch] = useState("");
  const [pasteText, setPasteText] = useState("");
  const [pasteOpen, setPasteOpen] = useState(false);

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
    toast.success(`Lançamento criado e conciliado em "${quickCategory}"!`);
    handleReconcileMatch(selectedLine.id);
  };

  const handleInternalTransfer = () => {
    if (!selectedLine) return;
    toast.success("Conciliado como Transferência entre Contas!");
    handleReconcileMatch(selectedLine.id);
  };

  const handleAutoReconcileAll = () => {
    const count = bankLines.filter((b) => b.suggestion || b.kind === "rule").length;
    if (count === 0) {
      toast.info("Nenhuma correspondência exata ou regra pronta encontrada.");
      return;
    }
    setBankLines((prev) => prev.filter((b) => !b.suggestion && b.kind !== "rule"));
    toast.success(`${count} transações foram auto-conciliadas!`);
  };

  const handlePasteImport = () => {
    const lines = pasteText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    if (!lines.length) {
      toast.error("Cole ao menos uma linha de extrato.");
      return;
    }

    const newItems = lines.map((line, idx) => {
      const parts = line.includes(";") ? line.split(";") : line.split("\t");
      const date = parts[0]?.trim() || new Date().toISOString().slice(0, 10);
      const desc = parts?.trim() || "Lançamento de Extrato";
      const valStr = (parts || "0").replace("R$", "").replace(/\./g, "").replace(",", ".").trim();
      const amount = Number(valStr) || 0;

      return {
        id: `paste-${Date.now()}-${idx}`,
        clientId: client.id,
        date: date.includes("/") ? date.split("/").reverse().join("-") : date,
        description: desc,
        amount,
        kind: "manual" as const,
      };
    });

    setBankLines((prev) => [...newItems, ...prev]);
    toast.success(`${newItems.length} linhas de extrato importadas com sucesso!`);
    setPasteText("");
    setPasteOpen(false);
    setSelectedId(newItems[0]?.id || null);
  };

  return (
    <AppShell
      title="Conciliação Bancária Inteligente"
      subtitle={`Extratos e correspondência financeira · ${client.name}`}
      actions={
        <div className="flex items-center gap-2">
          <Dialog open={pasteOpen} onOpenChange={setPasteOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <ClipboardPaste className="size-4" /> Colar Extrato (Paste Zone)
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Colar Linhas de Extrato (Excel / CSV)</DialogTitle>
                <DialogDescription>
                  Cole as linhas do seu extrato bancário no formato: <code>data;descrição;valor</code> (ou copiadas
                  direto do Excel).
                </DialogDescription>
              </DialogHeader>
              <div className="py-2">
                <Textarea
                  placeholder={`10/08/2026;Pix Recebido - Honorarios;1800,00\n15/08/2026;Energisa Tocantins;-150,00`}
                  rows={8}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                />
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setPasteOpen(false)}>
                  Cancelar
                </Button>
                <Button onClick={handlePasteImport}>Processar Linhas</Button>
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
