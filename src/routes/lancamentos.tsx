import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowDownLeft, ArrowUpRight, Calendar, Filter, Plus, Sprout, Tag } from "lucide-react";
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
import { entries as initialEntries, commodities } from "@/lib/mock-data";
import { brl, dateBR, maskCurrency, maskDate } from "@/lib/format";

export const Route = createFileRoute("/lancamentos")({
  component: LancamentosPage,
});

export function LancamentosPage() {
  const { client } = useActiveClient();
  const [entries, setEntries] = useState(initialEntries.filter((e) => e.clientId === client.id));
  const [filterType, setFilterType] = useState<"todos" | "pagar" | "receber">("todos");
  const [modalOpen, setModalOpen] = useState(false);

  // Formulário de Novo Lançamento
  const [desc, setDesc] = useState("");
  const [counterparty, setCounterparty] = useState("");
  const [category, setCategory] = useState("Insumos");
  const [type, setType] = useState<"pagar" | "receber">("pagar");
  const [rawAmount, setRawAmount] = useState("");
  const [rawDate, setRawDate] = useState("");
  const [isIndexed, setIsIndexed] = useState(false);
  const [selectedCommodity, setSelectedCommodity] = useState("soja");
  const [commodityQty, setCommodityQty] = useState<number>(100);

  const activeQuote = commodities.find((c) => c.id === selectedCommodity)?.price || 130;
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
      ...(isIndexed ? { indexed: { commodity: selectedCommodity, qty: commodityQty } } : {}),
    };

    setEntries((prev) => [newEntry, ...prev]);
    toast.success("Lançamento cadastrado com sucesso!");
    setModalOpen(false);
    setDesc("");
    setRawAmount("");
    setCounterparty("");
    setIsIndexed(false);
  };

  const filtered = entries.filter((e) => {
    if (filterType === "todos") return true;
    return e.type === filterType;
  });

  return (
    <AppShell
      title="Lançamentos Financeiros"
      subtitle={`Contas a pagar e a receber · ${client.name}`}
      actions={
        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="size-4" /> Novo Lançamento
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Novo Título Financeiro</DialogTitle>
              <DialogDescription>
                Registre provisões ou títulos a pagar/receber com suporte a indexação agro.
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
                  <Label>Data de Vencimento</Label>
                  <Input
                    placeholder="DD/MM/AAAA"
                    value={rawDate}
                    onChange={(e) => setRawDate(maskDate(e.target.value))}
                  />
                </div>
              </div>

              {/* BLINDAGEM AGRO: INDEXADOR DE COMMODITY */}
              <div className="rounded-lg border border-border bg-secondary/30 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                    <Sprout className="size-4" /> Indexar por Commodity (Agro)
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
                      <Label className="text-xs">Commodity</Label>
                      <Select value={selectedCommodity} onValueChange={setSelectedCommodity}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {commodities.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.name} ({brl(c.price)}/{c.unit})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Quantidade Física (Sacas/Arrobas)</Label>
                      <Input
                        type="number"
                        value={commodityQty}
                        onChange={(e) => setCommodityQty(Number(e.target.value))}
                      />
                    </div>
                    <div className="col-span-2 rounded bg-background p-2 text-right text-xs">
                      Valor Estimado em Reais:{" "}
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
              <Button onClick={handleSaveEntry}>Salvar Lançamento</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      }
    >
      <div className="panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant={filterType === "todos" ? "default" : "outline"}
              onClick={() => setFilterType("todos")}
            >
              Todos ({entries.length})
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
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Vencimento</th>
                <th className="px-4 py-3">Descrição</th>
                <th className="px-4 py-3">Favorecido / Fornecedor</th>
                <th className="px-4 py-3">Categoria</th>
                <th className="px-4 py-3 text-right">Valor</th>
                <th className="px-4 py-3 text-center">Status</th>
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
                        {entry.indexed.qty} sc {entry.indexed.commodity}
                      </Badge>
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
                    <Badge variant="outline" className="text-xs">
                      {entry.status === "aberto" ? "Em Aberto" : "Quitado"}
                    </Badge>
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
