import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Filter,
  Paperclip,
  Plus,
  Search,
  Sprout,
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
import { useActiveClient } from "@/context/client-context";
import { entries as initialEntries, type Entry } from "@/lib/mock-data";
import { brl, dateBR, maskCurrency, maskDate } from "@/lib/format";

export const Route = createFileRoute("/lancamentos")({
  head: () => ({
    meta: [
      { title: "Lançamentos Financeiros — BPO Flow" },
      {
        name: "description",
        content: "Gestão de contas a pagar, receber e status de conciliação bancária.",
      },
    ],
  }),
  component: LancamentosPage,
});

// Cotações oficiais para indexação
const marketCommodities = [
  { id: "soja", name: "Soja (Cepea Paranaguá)", unit: "sc 60kg", price: 151.36 },
  { id: "milho", name: "Milho (Cepea Campinas)", unit: "sc 60kg", price: 68.5 },
  { id: "boi", name: "Boi Gordo (@ B3)", unit: "@ arroba", price: 318.5 },
  { id: "cafe", name: "Café Arábica (Cepea)", unit: "sc 60kg", price: 1815.45 },
  { id: "dolar", name: "Dólar Comercial (USD)", unit: "USD", price: 5.17 },
];

export function LancamentosPage() {
  const { client } = useActiveClient();
  const [entries, setEntries] = useState<Entry[]>(
    initialEntries
      .filter((e) => e.clientId === client.id)
      .map((e, idx): Entry => ({
        ...e,
        isReconciled: idx % 2 === 0,
        ...(idx % 2 === 0 ? { reconciledAccount: "Banco Inter (C/C)" } : {}),
      })),
  );

  const [filterType, setFilterType] = useState<"todos" | "conciliados" | "pendentes" | "pagar" | "receber">("todos");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  const [desc, setDesc] = useState("");
  const [counterparty, setCounterparty] = useState("");
  const [category, setCategory] = useState("Insumos");
  const [type, setType] = useState<"pagar" | "receber">("pagar");
  const [rawAmount, setRawAmount] = useState("");
  const [rawDate, setRawDate] = useState("");
  const [isIndexed, setIsIndexed] = useState(false);
  const [selectedCommodity, setSelectedCommodity] = useState("soja");
  const [commodityQty, setCommodityQty] = useState<number>(100);
  const [attachmentName, setAttachmentName] = useState<string>("");
  const [isDragging, setIsDragging] = useState(false);

  const activeQuote = marketCommodities.find((c) => c.id === selectedCommodity)?.price || 151.36;
  const computedCommodityAmount = isIndexed ? commodityQty * activeQuote : 0;

  const handleSaveEntry = () => {
    if (!desc.trim()) {
      toast.error("Informe a descrição do lançamento.");
      return;
    }

    const finalAmount = isIndexed ? computedCommodityAmount : Number(rawAmount.replace(/\D/g, "")) / 100;

    if (!finalAmount) {
      toast.error("Informe um valor válido.");
      return;
    }

    const newEntry = {
      id: `ent-${Date.now()}`,
      clientId: client.id,
      type,
      description: desc.trim(),
      counterparty: counterparty.trim() || "Diversos",
      category,
      costCenter: "Geral",
      due: rawDate.includes("/") ? rawDate.split("/").reverse().join("-") : new Date().toISOString().slice(0, 10),
      amount: finalAmount,
      status: "aberto" as const,
      isReconciled: false,
      attachment: attachmentName || undefined,
      ...(isIndexed ? { indexed: { commodity: selectedCommodity, qty: commodityQty } } : {}),
    };

    setEntries((prev) => [newEntry, ...prev]);
    toast.success("Lançamento cadastrado com sucesso!");
    setModalOpen(false);
    setDesc("");
    setRawAmount("");
    setCounterparty("");
    setAttachmentName("");
    setIsIndexed(false);
  };

  const filtered = entries.filter((e) => {
    const matchSearch =
      e.description.toLowerCase().includes(search.toLowerCase()) ||
      e.counterparty.toLowerCase().includes(search.toLowerCase());
    if (!matchSearch) return false;

    if (filterType === "conciliados") return e.isReconciled;
    if (filterType === "pendentes") return !e.isReconciled;
    if (filterType === "pagar") return e.type === "pagar";
    if (filterType === "receber") return e.type === "receber";
    return true;
  });

  return (
    <AppShell
      title="Lançamentos Financeiros"
      subtitle={`Controle de títulos e conciliação · Cliente: ${client.name}`}
      actions={
        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="size-4" /> Novo Lançamento
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Cadastrar Lançamento Financeiro</DialogTitle>
              <DialogDescription>
                Registre títulos a pagar/receber com conversão dinâmica por cotação de mercado.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="grid grid-cols-2 gap-3">
                <Button
                  type="button"
                  variant={type === "pagar" ? "default" : "outline"}
                  onClick={() => setType("pagar")}
                >
                  <ArrowUpRight className="size-4 text-destructive" /> A Pagar
                </Button>
                <Button
                  type="button"
                  variant={type === "receber" ? "default" : "outline"}
                  onClick={() => setType("receber")}
                >
                  <ArrowDownLeft className="size-4 text-success" /> A Receber
                </Button>
              </div>

              <div className="space-y-1.5">
                <Label>Descrição do Título *</Label>
                <Input
                  placeholder="Ex: Compra de Fertilizante ou Honorários BPO"
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Favorecido / Fornecedor</Label>
                  <Input
                    placeholder="Ex: AgroInsumos LTDA"
                    value={counterparty}
                    onChange={(e) => setCounterparty(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Vencimento</Label>
                  <Input
                    placeholder="DD/MM/AAAA"
                    value={rawDate}
                    onChange={(e) => setRawDate(maskDate(e.target.value))}
                  />
                </div>
              </div>

              {/* ANEXO POR ARRASTE */}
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
                    setAttachmentName(file.name);
                    toast.success(`Arquivo "${file.name}" anexado!`);
                  }
                }}
                className={`rounded-lg border-2 border-dashed p-4 text-center transition-all ${
                  isDragging ? "border-primary bg-primary/10" : "border-border hover:bg-secondary/30"
                }`}
              >
                <UploadCloud className="mx-auto size-6 text-muted-foreground mb-1" />
                <Label htmlFor="entry-file" className="cursor-pointer text-xs font-medium text-primary hover:underline">
                  {attachmentName
                    ? `Anexo: ${attachmentName}`
                    : "Arraste ou clique para anexar boleto/NF (PDF, XML, Imagem)"}
                </Label>
                <input
                  id="entry-file"
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setAttachmentName(f.name);
                  }}
                />
              </div>

              {/* INDEXADOR DE COMMODITIES E COTAÇÕES REAIS */}
              <div className="rounded-lg border border-border bg-secondary/30 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                    <Sprout className="size-4" /> Indexar por Commodity / Moeda
                  </span>
                  <input
                    type="checkbox"
                    checked={isIndexed}
                    onChange={(e) => setIsIndexed(e.target.checked)}
                    className="size-4 rounded border-border text-primary"
                  />
                </div>

                {isIndexed ? (
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Moeda / Commodity</Label>
                      <Select value={selectedCommodity} onValueChange={setSelectedCommodity}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {marketCommodities.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.name} ({brl(c.price)}/{c.unit})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Quantidade (Sacas/Arrobas/USD)</Label>
                      <Input
                        type="number"
                        value={commodityQty}
                        onChange={(e) => setCommodityQty(Number(e.target.value))}
                      />
                    </div>
                    <div className="col-span-2 rounded bg-background p-2 text-right text-xs">
                      Valor Convertido em R$:{" "}
                      <strong className="text-sm font-bold text-primary">{brl(computedCommodityAmount)}</strong>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <Label>Valor em Reais (R$) *</Label>
                    <Input
                      placeholder="R$ 0,00"
                      value={rawAmount}
                      onChange={(e) => setRawAmount(maskCurrency(e.target.value))}
                    />
                  </div>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setModalOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleSaveEntry}>Salvar Título</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      }
    >
      <div className="panel p-5 space-y-4">
        {/* BARRA DE FILTROS */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={filterType === "todos" ? "default" : "outline"}
              onClick={() => setFilterType("todos")}
            >
              Todos ({entries.length})
            </Button>
            <Button
              size="sm"
              variant={filterType === "conciliados" ? "default" : "outline"}
              onClick={() => setFilterType("conciliados")}
              className={filterType === "conciliados" ? "bg-emerald-600 hover:bg-emerald-700 text-white" : ""}
            >
              <CheckCircle2 className="size-3.5 mr-1" /> Conciliados no Banco
            </Button>
            <Button
              size="sm"
              variant={filterType === "pendentes" ? "default" : "outline"}
              onClick={() => setFilterType("pendentes")}
              className={filterType === "pendentes" ? "bg-amber-600 hover:bg-amber-700 text-white" : ""}
            >
              <Clock className="size-3.5 mr-1" /> Pendentes de Extrato
            </Button>
            <Button
              size="sm"
              variant={filterType === "pagar" ? "default" : "outline"}
              onClick={() => setFilterType("pagar")}
            >
              A Pagar
            </Button>
            <Button
              size="sm"
              variant={filterType === "receber" ? "default" : "outline"}
              onClick={() => setFilterType("receber")}
            >
              A Receber
            </Button>
          </div>

          <div className="relative min-w-[14rem]">
            <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar por descrição ou favorecido..."
              className="h-9 pl-8 text-xs"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* TABELA DE LANÇAMENTOS */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Vencimento</th>
                <th className="px-4 py-3">Descrição</th>
                <th className="px-4 py-3">Favorecido / Fornecedor</th>
                <th className="px-4 py-3">Categoria</th>
                <th className="px-4 py-3 text-right">Valor</th>
                <th className="px-4 py-3 text-center">Status Conciliação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filtered.map((entry) => (
                <tr key={entry.id} className="hover:bg-secondary/40">
                  <td className="num px-4 py-3 text-xs text-muted-foreground">{dateBR(entry.due)}</td>
                  <td className="px-4 py-3 font-medium">
                    {entry.description}
                    {entry.indexed && (
                      <Badge variant="outline" className="ml-2 border-primary/40 text-[10px] text-primary">
                        {entry.indexed.qty} {entry.indexed.commodity === "dolar" ? "USD" : "sc"} (
                        {entry.indexed.commodity})
                      </Badge>
                    )}
                    {entry.attachment && (
                      <span
                        className="ml-2 inline-flex items-center text-xs text-muted-foreground"
                        title={entry.attachment}
                      >
                        <Paperclip className="size-3" />
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{entry.counterparty}</td>
                  <td className="px-4 py-3">
                    <Badge variant="secondary" className="text-xs">
                      {entry.category}
                    </Badge>
                  </td>
                  <td
                    className={`num px-4 py-3 text-right font-bold ${entry.type === "receber" ? "text-success" : ""}`}
                  >
                    {brl(entry.amount)}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {entry.isReconciled ? (
                      <Badge className="bg-emerald-500/15 text-emerald-600 border border-emerald-500/30 text-xs gap-1">
                        <CheckCircle2 className="size-3" /> Conciliado ({entry.reconciledAccount || "Banco"})
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="bg-amber-500/10 text-amber-600 border-amber-500/30 text-xs gap-1"
                      >
                        <Clock className="size-3" /> Pendente de Extrato
                      </Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
