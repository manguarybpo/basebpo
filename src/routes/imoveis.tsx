import { useState, useMemo, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  AlertTriangle,
  Boxes,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  DollarSign,
  FileCheck2,
  FileSpreadsheet,
  Layers,
  Package,
  Plus,
  Receipt,
  Search,
  Tag,
  Trash2,
  Truck,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { useActiveClient } from "@/context/client-context";
import { brl, dateBR } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/imoveis")({
  head: () => ({
    meta: [
      { title: "Gestão de Patrimônio & Imóveis — BPO Flow" },
      {
        name: "description",
        content: "Gestão de imóveis, despesas recorrentes sincronizadas na agenda, bens e estoque.",
      },
    ],
  }),
  component: ImoveisPage,
});

export type PropertyExpense = {
  id: string;
  description: string;
  category: string;
  amount: number;
  frequency: "mensal" | "anual";
  dueDay: number;
};

export type Property = {
  id: string;
  clientId: string;
  name: string;
  type: "urbano" | "rural" | "comercial" | "galpao";
  usage: "proprio" | "alugado" | "arrendado";
  city: string;
  address: string;
  area: number;
  marketValue: number;
  expenses: PropertyExpense[];
};

export function ImoveisPage() {
  const { client } = useActiveClient();

  const propsKey = `agrobpo:properties:${client.id}`;
  const agendaKey = `agrobpo:property_agenda:${client.id}`;

  const [properties, setProperties] = useState<Property[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(propsKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const p = localStorage.getItem(propsKey);
      setProperties(p ? JSON.parse(p) : []);
    } catch {
      setProperties([]);
    }
  }, [client.id, propsKey]);

  const saveProperties = (updated: Property[]) => {
    setProperties(updated);
    try {
      localStorage.setItem(propsKey, JSON.stringify(updated));
      // Sincroniza automaticamente com a agenda
      const allExpenses = updated.flatMap((p) =>
        (p.expenses || []).map((e) => ({
          ...e,
          propertyName: p.name,
          date: `2026-08-${String(e.dueDay).padStart(2, "0")}`,
        })),
      );
      localStorage.setItem(agendaKey, JSON.stringify(allExpenses));
    } catch {}
  };

  const [selectedPropId, setSelectedPropId] = useState<string>(properties[0]?.id || "");
  const [propModalOpen, setPropModalOpen] = useState(false);
  const [expModalOpen, setExpModalOpen] = useState(false);
  const [propToDelete, setPropToDelete] = useState<Property | null>(null);

  // Form states - Imóvel
  const [pName, setPName] = useState("");
  const [pType, setPType] = useState<Property["type"]>("comercial");
  const [pAddress, setPAddress] = useState("");
  const [pValue, setPValue] = useState("");

  // Form states - Despesa de Imóvel com Categorização Total
  const [eDesc, setEDesc] = useState("");
  const [eCat, setECat] = useState("Condomínio");
  const [eAmount, setEAmount] = useState("");
  const [eFreq, setEFreq] = useState<"mensal" | "anual">("mensal");
  const [eDueDay, setEDueDay] = useState("10");

  const currentProperty = properties.find((p) => p.id === selectedPropId) || properties[0];
  const totalPatrimonioImoveis = properties.reduce((acc, p) => acc + (p.marketValue || 0), 0);
  const totalDespesasFixasMensais = properties.reduce((acc, p) => {
    return acc + (p.expenses || []).reduce((s, e) => s + (e.frequency === "mensal" ? e.amount : e.amount / 12), 0);
  }, 0);

  const handleAddProperty = () => {
    if (!pName.trim()) {
      toast.error("Informe o nome do imóvel.");
      return;
    }
    const newProp: Property = {
      id: `prop-${Date.now()}`,
      clientId: client.id,
      name: pName.trim(),
      type: pType,
      usage: "proprio",
      city: client.city || "Palmas / TO",
      address: pAddress.trim() || "Endereço não informado",
      area: 100,
      marketValue: Number(pValue.replace(/\D/g, "")) || 350000,
      expenses: [],
    };
    const updated = [...properties, newProp];
    saveProperties(updated);
    setSelectedPropId(newProp.id);
    toast.success(`Imóvel "${newProp.name}" cadastrado!`);
    setPName("");
    setPAddress("");
    setPValue("");
    setPropModalOpen(false);
  };

  const handleConfirmDeleteProperty = () => {
    if (!propToDelete) return;
    const updated = properties.filter((p) => p.id !== propToDelete.id);
    saveProperties(updated);
    if (selectedPropId === propToDelete.id) {
      setSelectedPropId(updated[0]?.id || "");
    }
    toast.success(`Imóvel "${propToDelete.name}" e despesas excluídos!`);
    setPropToDelete(null);
  };

  const handleAddExpenseToProperty = () => {
    if (!currentProperty) {
      toast.error("Selecione um imóvel.");
      return;
    }
    if (!eDesc.trim() || !eAmount) {
      toast.error("Preencha descrição e valor.");
      return;
    }
    const newExp: PropertyExpense = {
      id: `exp-${Date.now()}`,
      description: eDesc.trim(),
      category: eCat,
      amount: Number(eAmount.replace(/\D/g, "")) / 100 || 100,
      frequency: eFreq,
      dueDay: Number(eDueDay) || 10,
    };
    const updated = properties.map((p) =>
      p.id === currentProperty.id ? { ...p, expenses: [...(p.expenses || []), newExp] } : p,
    );
    saveProperties(updated);
    toast.success(`Despesa vinculada ao imóvel e enviada para a Agenda Financeira!`);
    setEDesc("");
    setEAmount("");
    setExpModalOpen(false);
  };

  const handleDeleteExpense = (expenseId: string) => {
    if (!currentProperty) return;
    const updated = properties.map((p) =>
      p.id === currentProperty.id ? { ...p, expenses: p.expenses.filter((e) => e.id !== expenseId) } : p,
    );
    saveProperties(updated);
    toast.info("Despesa removida do imóvel e da agenda.");
  };

  return (
    <AppShell
      title="Gestão de Imóveis & Despesas Recorrentes"
      subtitle={`Controle patrimonial e compromissos sincronizados na agenda · Cliente: ${client.name}`}
      actions={
        <Dialog open={propModalOpen} onOpenChange={setPropModalOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="size-4" /> Cadastrar Imóvel
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Cadastrar Novo Imóvel</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div className="space-y-1">
                <Label>Nome do Imóvel *</Label>
                <Input
                  placeholder="Ex: Escritório Sede ou Galpão"
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label>Tipo</Label>
                  <Select value={pType} onValueChange={(v) => setPType(v as Property["type"])}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="comercial">Comercial</SelectItem>
                      <SelectItem value="urbano">Residencial</SelectItem>
                      <SelectItem value="rural">Rural / Fazenda</SelectItem>
                      <SelectItem value="galpao">Galpão</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Valor Estimado</Label>
                  <Input placeholder="R$ 500.000,00" value={pValue} onChange={(e) => setPValue(e.target.value)} />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setPropModalOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleAddProperty}>Salvar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      }
    >
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="panel p-5 space-y-1">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Patrimônio Imobiliário</p>
          <p className="text-2xl font-bold num text-foreground">{brl(totalPatrimonioImoveis)}</p>
          <p className="text-xs text-muted-foreground">{properties.length} imóveis sob gestão</p>
        </div>
        <div className="panel p-5 space-y-1">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Despesas Fixas / Mês (Sincronizadas com Agenda)
          </p>
          <p className="text-2xl font-bold num text-destructive">{brl(totalDespesasFixasMensais)}</p>
          <p className="text-xs text-muted-foreground">IPTU, Condomínio, Energia, Água, Aluguel</p>
        </div>
      </section>

      {properties.length === 0 ? (
        <div className="panel p-12 text-center text-sm text-muted-foreground space-y-3">
          <Building2 className="mx-auto size-9 text-muted-foreground/40" />
          <p className="font-semibold text-foreground">Nenhum imóvel cadastrado para {client.name}.</p>
          <Button size="sm" onClick={() => setPropModalOpen(true)}>
            <Plus className="size-4" /> Cadastrar Primeiro Imóvel
          </Button>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Selecione o Imóvel</p>
            {properties.map((p) => {
              const isSelected = p.id === currentProperty?.id;
              const totalCost = (p.expenses || []).reduce(
                (s, e) => s + (e.frequency === "mensal" ? e.amount : e.amount / 12),
                0,
              );

              return (
                <div
                  key={p.id}
                  onClick={() => setSelectedPropId(p.id)}
                  className={`group relative w-full cursor-pointer rounded-xl border p-4 text-left transition-all ${
                    isSelected
                      ? "border-primary bg-primary/10 shadow-sm"
                      : "border-border bg-card hover:bg-secondary/50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-sm text-foreground truncate">{p.name}</p>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="size-7 p-0 text-muted-foreground hover:text-destructive"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPropToDelete(p);
                      }}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 truncate">{p.address}</p>
                  <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2 text-xs">
                    <span className="text-muted-foreground">Despesas / Mês:</span>
                    <strong className="num text-destructive font-semibold">{brl(totalCost)}</strong>
                  </div>
                </div>
              );
            })}
          </div>

          {currentProperty ? (
            <div className="panel p-6 space-y-6">
              <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
                <div>
                  <h2 className="text-lg font-bold text-foreground">{currentProperty.name}</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Valor de Mercado:{" "}
                    <strong className="text-foreground num">{brl(currentProperty.marketValue)}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Dialog open={expModalOpen} onOpenChange={setExpModalOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm">
                        <Receipt className="size-4" /> Anexar Despesa Fixa
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md">
                      <DialogHeader>
                        <DialogTitle>Anexar e Categorizar Despesa</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-3 py-2">
                        <div className="space-y-1">
                          <Label>Descrição da Conta *</Label>
                          <Input
                            placeholder="Ex: Condomínio ou IPTU 2026"
                            value={eDesc}
                            onChange={(e) => setEDesc(e.target.value)}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <Label>Categoria</Label>
                            <Select value={eCat} onValueChange={setECat}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Condomínio">Condomínio</SelectItem>
                                <SelectItem value="IPTU">IPTU</SelectItem>
                                <SelectItem value="ITR">ITR</SelectItem>
                                <SelectItem value="Energia Elétrica">Energia Elétrica</SelectItem>
                                <SelectItem value="Água & Esgoto">Água & Esgoto</SelectItem>
                                <SelectItem value="Aluguel">Aluguel</SelectItem>
                                <SelectItem value="Seguro Predial">Seguro Predial</SelectItem>
                                <SelectItem value="Manutenção Predial">Manutenção Predial</SelectItem>
                                <SelectItem value="Internet & Telefonia">Internet & Telefonia</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1">
                            <Label>Valor Previsto (R$)</Label>
                            <Input placeholder="R$ 0,00" value={eAmount} onChange={(e) => setEAmount(e.target.value)} />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <Label>Frequência</Label>
                            <Select value={eFreq} onValueChange={(v) => setEFreq(v as "mensal" | "anual")}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="mensal">Mensal</SelectItem>
                                <SelectItem value="anual">Anual</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1">
                            <Label>Dia de Vencimento</Label>
                            <Input
                              type="number"
                              min={1}
                              max={31}
                              value={eDueDay}
                              onChange={(e) => setEDueDay(e.target.value)}
                            />
                          </div>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setExpModalOpen(false)}>
                          Cancelar
                        </Button>
                        <Button onClick={handleAddExpenseToProperty}>Salvar Despesa</Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </header>

              <div className="space-y-3">
                <h3 className="text-sm font-bold text-foreground">Despesas Fixas e Contas Vinculadas a este Imóvel</h3>
                {(currentProperty.expenses || []).length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                    Nenhuma despesa vinculada. Clique em "Anexar Despesa Fixa".
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Compromisso</TableHead>
                        <TableHead>Categoria</TableHead>
                        <TableHead>Frequência</TableHead>
                        <TableHead>Vencimento</TableHead>
                        <TableHead className="text-right">Valor</TableHead>
                        <TableHead className="text-right">Ação</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {currentProperty.expenses.map((exp) => (
                        <TableRow key={exp.id}>
                          <TableCell className="font-medium">{exp.description}</TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="text-xs">
                              {exp.category}
                            </Badge>
                          </TableCell>
                          <TableCell className="capitalize text-xs text-muted-foreground">{exp.frequency}</TableCell>
                          <TableCell className="num text-xs">Todo dia {exp.dueDay}</TableCell>
                          <TableCell className="num text-right font-bold text-destructive">{brl(exp.amount)}</TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 px-2 text-destructive"
                              onClick={() => handleDeleteExpense(exp.id)}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
            </div>
          ) : null}
        </div>
      )}

      <AlertDialog open={!!propToDelete} onOpenChange={(open) => !open && setPropToDelete(null)}>
        <AlertDialogContent className="bg-slate-900 border-slate-800 text-slate-100">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">Excluir imóvel "{propToDelete?.name}"?</AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400 text-xs">
              Isso removerá permanentemente o imóvel e todas as despesas vinculadas a ele.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-slate-800 bg-slate-800 text-slate-200">Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDeleteProperty} className="bg-destructive text-white font-bold">
              Sim, Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}
