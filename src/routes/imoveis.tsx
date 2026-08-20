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
        content: "Gestão de imóveis, despesas recorrentes anexadas, bens móveis e controle de estoque.",
      },
    ],
  }),
  component: ImoveisPage,
});

export type PropertyExpense = {
  id: string;
  description: string;
  category: "IPTU" | "ITR" | "Condomínio" | "Energia" | "Água" | "Aluguel" | "Seguro" | "Manutenção";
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

export type MovableAsset = {
  id: string;
  clientId: string;
  name: string;
  category: "Veículo" | "Maquinário" | "Equipamento TI" | "Mobiliário";
  tag: string;
  acquisitionDate: string;
  value: number;
  status: "ativo" | "manutencao" | "baixado";
};

export type InventoryItem = {
  id: string;
  clientId: string;
  sku: string;
  name: string;
  category: string;
  qty: number;
  minQty: number;
  unit: string;
  unitCost: number;
};

export function ImoveisPage() {
  const { client } = useActiveClient();

  const propsKey = `agrobpo:properties:${client.id}`;
  const movsKey = `agrobpo:movables:${client.id}`;
  const invKey = `agrobpo:inventory:${client.id}`;

  // 1. Bens Imóveis do Cliente
  const [properties, setProperties] = useState<Property[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(propsKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // 2. Bens Móveis / Equipamentos
  const [movables, setMovables] = useState<MovableAsset[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(movsKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // 3. Estoque / Almoxarifado
  const [inventory, setInventory] = useState<InventoryItem[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(invKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const p = localStorage.getItem(propsKey);
      setProperties(p ? JSON.parse(p) : []);
      const m = localStorage.getItem(movsKey);
      setMovables(m ? JSON.parse(m) : []);
      const i = localStorage.getItem(invKey);
      setInventory(i ? JSON.parse(i) : []);
    } catch {
      setProperties([]);
      setMovables([]);
      setInventory([]);
    }
  }, [client.id, propsKey, movsKey, invKey]);

  const saveProperties = (updated: Property[]) => {
    setProperties(updated);
    try {
      localStorage.setItem(propsKey, JSON.stringify(updated));
    } catch {}
  };

  const saveMovables = (updated: MovableAsset[]) => {
    setMovables(updated);
    try {
      localStorage.setItem(movsKey, JSON.stringify(updated));
    } catch {}
  };

  const saveInventory = (updated: InventoryItem[]) => {
    setInventory(updated);
    try {
      localStorage.setItem(invKey, JSON.stringify(updated));
    } catch {}
  };

  const [selectedPropId, setSelectedPropId] = useState<string>(properties[0]?.id || "");
  const [propModalOpen, setPropModalOpen] = useState(false);
  const [expModalOpen, setExpModalOpen] = useState(false);
  const [movModalOpen, setMovModalOpen] = useState(false);
  const [invModalOpen, setInvModalOpen] = useState(false);

  // Estados de confirmação para exclusão
  const [propToDelete, setPropToDelete] = useState<Property | null>(null);

  // Form states - Imóvel
  const [pName, setPName] = useState("");
  const [pType, setPType] = useState<Property["type"]>("comercial");
  const [pAddress, setPAddress] = useState("");
  const [pValue, setPValue] = useState("");

  // Form states - Despesa de Imóvel
  const [eDesc, setEDesc] = useState("");
  const [eCat, setECat] = useState<PropertyExpense["category"]>("IPTU");
  const [eAmount, setEAmount] = useState("");
  const [eFreq, setEFreq] = useState<"mensal" | "anual">("mensal");
  const [eDueDay, setEDueDay] = useState("10");

  // Form states - Bem Móvel
  const [mName, setMName] = useState("");
  const [mCat, setMCat] = useState<MovableAsset["category"]>("Equipamento TI");
  const [mTag, setMTag] = useState("");
  const [mValue, setMValue] = useState("");

  // Form states - Estoque
  const [iName, setIName] = useState("");
  const [iSku, setISku] = useState("");
  const [iQty, setIQty] = useState("1");
  const [iCost, setICost] = useState("");

  const currentProperty = properties.find((p) => p.id === selectedPropId) || properties[0];

  const totalPatrimonioImoveis = properties.reduce((acc, p) => acc + (p.marketValue || 0), 0);
  const totalDespesasFixasMensais = properties.reduce((acc, p) => {
    return acc + (p.expenses || []).reduce((s, e) => s + (e.frequency === "mensal" ? e.amount : e.amount / 12), 0);
  }, 0);
  const totalEstoque = inventory.reduce((acc, i) => acc + i.qty * i.unitCost, 0);

  // 1. Cadastrar Imóvel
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

  // 2. Excluir Imóvel Completo
  const handleConfirmDeleteProperty = () => {
    if (!propToDelete) return;
    const updated = properties.filter((p) => p.id !== propToDelete.id);
    saveProperties(updated);
    if (selectedPropId === propToDelete.id) {
      setSelectedPropId(updated[0]?.id || "");
    }
    toast.success(`Imóvel "${propToDelete.name}" e suas despesas foram excluídos!`);
    setPropToDelete(null);
  };

  // 3. Vincular Despesa Recorrente ao Imóvel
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
    toast.success(`Despesa vinculada a ${currentProperty.name}!`);
    setEDesc("");
    setEAmount("");
    setExpModalOpen(false);
  };

  // 4. Excluir Despesa Vinculada ao Imóvel
  const handleDeleteExpense = (expenseId: string) => {
    if (!currentProperty) return;
    const updated = properties.map((p) =>
      p.id === currentProperty.id ? { ...p, expenses: p.expenses.filter((e) => e.id !== expenseId) } : p,
    );
    saveProperties(updated);
    toast.info("Despesa desvinculada do imóvel.");
  };

  // 5. Cadastrar Bem Móvel
  const handleAddMovable = () => {
    if (!mName.trim()) {
      toast.error("Informe o nome do bem.");
      return;
    }
    const newM: MovableAsset = {
      id: `mov-${Date.now()}`,
      clientId: client.id,
      name: mName.trim(),
      category: mCat,
      tag: mTag.trim() || `PAT-00${Math.floor(Math.random() * 80 + 10)}`,
      acquisitionDate: dateBR(new Date().toISOString().slice(0, 10)),
      value: Number(mValue.replace(/\D/g, "")) || 1000,
      status: "ativo",
    };
    const updated = [...movables, newM];
    saveMovables(updated);
    toast.success(`Bem "${newM.name}" cadastrado!`);
    setMName("");
    setMTag("");
    setMValue("");
    setMovModalOpen(false);
  };

  // 6. Excluir Bem Móvel
  const handleDeleteMovable = (movableId: string) => {
    const updated = movables.filter((m) => m.id !== movableId);
    saveMovables(updated);
    toast.success("Bem móvel excluído com sucesso!");
  };

  // 7. Adicionar ao Estoque
  const handleAddInventory = () => {
    if (!iName.trim()) {
      toast.error("Informe o item.");
      return;
    }
    const newInv: InventoryItem = {
      id: `inv-${Date.now()}`,
      clientId: client.id,
      sku: iSku.trim() || `SKU-${Math.floor(Math.random() * 800 + 100)}`,
      name: iName.trim(),
      category: "Geral",
      qty: Number(iQty) || 1,
      minQty: 2,
      unit: "un",
      unitCost: Number(iCost.replace(/\D/g, "")) / 100 || 50,
    };
    const updated = [...inventory, newInv];
    saveInventory(updated);
    toast.success(`Item "${newInv.name}" adicionado ao estoque!`);
    setIName("");
    setISku("");
    setIQty("1");
    setICost("");
    setInvModalOpen(false);
  };

  // 8. Excluir do Estoque
  const handleDeleteInventory = (itemId: string) => {
    const updated = inventory.filter((i) => i.id !== itemId);
    saveInventory(updated);
    toast.success("Item removido do estoque!");
  };

  return (
    <AppShell
      title="Gestão de Patrimônio & Ativos"
      subtitle={`Imóveis com despesas fixas, bens móveis e estoque · Cliente: ${client.name}`}
      actions={
        <div className="flex items-center gap-2">
          <Dialog open={propModalOpen} onOpenChange={setPropModalOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="size-4" /> Cadastrar Imóvel
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Cadastrar Novo Imóvel</DialogTitle>
                <DialogDescription>
                  Adicione o imóvel para vincular as despesas de IPTU, condomínio e utilidades.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 py-2">
                <div className="space-y-1">
                  <Label>Nome / Identificação do Imóvel *</Label>
                  <Input
                    placeholder="Ex: Galpão Logístico ou Escritório Central"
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
                        <SelectItem value="comercial">Comercial / Sala</SelectItem>
                        <SelectItem value="urbano">Residencial / Urbano</SelectItem>
                        <SelectItem value="rural">Fazenda / Rural</SelectItem>
                        <SelectItem value="galpao">Galpão / Depósito</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Valor de Mercado (R$)</Label>
                    <Input placeholder="R$ 500.000,00" value={pValue} onChange={(e) => setPValue(e.target.value)} />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>Endereço Completo</Label>
                  <Input
                    placeholder="Rua, número, bairro e cidade"
                    value={pAddress}
                    onChange={(e) => setPAddress(e.target.value)}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setPropModalOpen(false)}>
                  Cancelar
                </Button>
                <Button onClick={handleAddProperty}>Salvar Imóvel</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      }
    >
      {/* 3 CARDS KPIS DE PATRIMÔNIO */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="panel p-5 space-y-1">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Valor em Bens Imóveis</p>
          <p className="text-2xl font-bold num text-foreground">{brl(totalPatrimonioImoveis)}</p>
          <p className="text-xs text-muted-foreground">{properties.length} imóveis cadastrados</p>
        </div>
        <div className="panel p-5 space-y-1">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Despesas Fixas de Imóvel / Mês
          </p>
          <p className="text-2xl font-bold num text-destructive">{brl(totalDespesasFixasMensais)}</p>
          <p className="text-xs text-muted-foreground">IPTU, Condomínio, Energia, Água</p>
        </div>
        <div className="panel p-5 space-y-1">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Posição de Estoque / Bens
          </p>
          <p className="text-2xl font-bold num text-emerald-600">{brl(totalEstoque)}</p>
          <p className="text-xs text-muted-foreground">{inventory.length} itens no almoxarifado</p>
        </div>
      </section>

      {/* ABAS DO MÓDULO */}
      <Tabs defaultValue="imoveis" className="space-y-4">
        <TabsList className="bg-secondary/60 p-1">
          <TabsTrigger value="imoveis" className="text-xs font-semibold px-4">
            <Building2 className="size-3.5 mr-1.5" /> Gestão de Imóveis & Despesas ({properties.length})
          </TabsTrigger>
          <TabsTrigger value="moveis" className="text-xs font-semibold px-4">
            <Truck className="size-3.5 mr-1.5" /> Bens Móveis & Maquinários ({movables.length})
          </TabsTrigger>
          <TabsTrigger value="estoque" className="text-xs font-semibold px-4">
            <Package className="size-3.5 mr-1.5" /> Controle de Estoque & Almoxarifado ({inventory.length})
          </TabsTrigger>
        </TabsList>

        {/* ABA 1: IMÓVEIS E DESPESAS RECORRENTES */}
        <TabsContent value="imoveis" className="space-y-6">
          {properties.length === 0 ? (
            <div className="panel p-12 text-center text-sm text-muted-foreground space-y-3">
              <Building2 className="mx-auto size-9 text-muted-foreground/40" />
              <p className="font-semibold text-foreground">Nenhum imóvel cadastrado para {client.name}.</p>
              <p className="text-xs max-w-sm mx-auto">
                Cadastre o primeiro imóvel para começar a vincular e controlar as despesas de IPTU, condomínio e
                aluguel.
              </p>
              <Button size="sm" onClick={() => setPropModalOpen(true)}>
                <Plus className="size-4" /> Cadastrar Primeiro Imóvel
              </Button>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
              {/* Lista de Imóveis à Esquerda */}
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Selecione o Imóvel
                </p>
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
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-sm text-foreground truncate">{p.name}</p>
                          <Badge variant="outline" className="text-[10px] uppercase mt-1">
                            {p.type}
                          </Badge>
                        </div>
                        {/* BOTÃO EXCLUIR IMÓVEL */}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="size-7 p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPropToDelete(p);
                          }}
                          title={`Excluir imóvel ${p.name}`}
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

              {/* Detalhes do Imóvel e Despesas Recorrentes Anexadas à Direita */}
              {currentProperty ? (
                <div className="panel p-6 space-y-6">
                  <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
                    <div>
                      <h2 className="text-lg font-bold text-foreground">{currentProperty.name}</h2>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {currentProperty.address} · Valor de Mercado:{" "}
                        <strong className="text-foreground num">{brl(currentProperty.marketValue)}</strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-destructive border-destructive/30 hover:bg-destructive/10"
                        onClick={() => setPropToDelete(currentProperty)}
                      >
                        <Trash2 className="size-4" /> Excluir Imóvel
                      </Button>

                      {/* MODAL PARA ANEXAR DESPESA RECORRENTE AO IMÓVEL */}
                      <Dialog open={expModalOpen} onOpenChange={setExpModalOpen}>
                        <DialogTrigger asChild>
                          <Button size="sm">
                            <Receipt className="size-4" /> Anexar Despesa Fixa
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md">
                          <DialogHeader>
                            <DialogTitle>Anexar Despesa Recorrente</DialogTitle>
                            <DialogDescription>
                              Vincule IPTU, condomínio, aluguel ou contas a <strong>{currentProperty.name}</strong>.
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-3 py-2">
                            <div className="space-y-1">
                              <Label>Descrição da Despesa *</Label>
                              <Input
                                placeholder="Ex: Condomínio Mensal ou IPTU 2026"
                                value={eDesc}
                                onChange={(e) => setEDesc(e.target.value)}
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div className="space-y-1">
                                <Label>Categoria</Label>
                                <Select value={eCat} onValueChange={(v) => setECat(v as PropertyExpense["category"])}>
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="Condomínio">Condomínio</SelectItem>
                                    <SelectItem value="IPTU">IPTU</SelectItem>
                                    <SelectItem value="ITR">ITR</SelectItem>
                                    <SelectItem value="Energia">Energia Elétrica</SelectItem>
                                    <SelectItem value="Água">Água & Esgoto</SelectItem>
                                    <SelectItem value="Aluguel">Aluguel</SelectItem>
                                    <SelectItem value="Seguro">Seguro Predial</SelectItem>
                                    <SelectItem value="Manutenção">Manutenção</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-1">
                                <Label>Valor Previsto (R$) *</Label>
                                <Input
                                  placeholder="R$ 0,00"
                                  value={eAmount}
                                  onChange={(e) => setEAmount(e.target.value)}
                                />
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

                  {/* TABELA DE DESPESAS VINCULADAS */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-foreground">Despesas Fixas Anexadas a este Imóvel</h3>
                    {(currentProperty.expenses || []).length === 0 ? (
                      <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                        Nenhuma despesa recorrente anexada a este imóvel.
                      </div>
                    ) : (
                      <div className="overflow-x-auto rounded-lg border border-border">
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
                                <TableCell className="capitalize text-xs text-muted-foreground">
                                  {exp.frequency}
                                </TableCell>
                                <TableCell className="num text-xs">Todo dia {exp.dueDay}</TableCell>
                                <TableCell className="num text-right font-bold text-destructive">
                                  {brl(exp.amount)}
                                </TableCell>
                                <TableCell className="text-right">
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-8 px-2 text-destructive hover:bg-destructive/10"
                                    onClick={() => handleDeleteExpense(exp.id)}
                                    title="Excluir despesa"
                                  >
                                    <Trash2 className="size-3.5" />
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </TabsContent>

        {/* ABA 2: BENS MÓVEIS E MAQUINÁRIOS */}
        <TabsContent value="moveis" className="space-y-4">
          <div className="panel p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-bold">Bens Móveis, Veículos & Equipamentos</h3>
                <p className="text-xs text-muted-foreground">Controle de patrimônio, tombamento e valores</p>
              </div>
              <Dialog open={movModalOpen} onOpenChange={setMovModalOpen}>
                <DialogTrigger asChild>
                  <Button size="sm">
                    <Plus className="size-4" /> Cadastrar Bem Móvel
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Cadastrar Bem Móvel</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-3 py-2">
                    <div className="space-y-1">
                      <Label>Descrição / Nome do Bem *</Label>
                      <Input
                        placeholder="Ex: Trator John Deere ou Notebook"
                        value={mName}
                        onChange={(e) => setMName(e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label>Categoria</Label>
                        <Select value={mCat} onValueChange={(v) => setMCat(v as MovableAsset["category"])}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Veículo">Veículo / Frota</SelectItem>
                            <SelectItem value="Maquinário">Maquinário</SelectItem>
                            <SelectItem value="Equipamento TI">Equipamento de TI</SelectItem>
                            <SelectItem value="Mobiliário">Mobiliário</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label>Plaqueta / Tag</Label>
                        <Input placeholder="PAT-0045" value={mTag} onChange={(e) => setMTag(e.target.value)} />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label>Valor Estimado (R$)</Label>
                      <Input placeholder="R$ 15.000,00" value={mValue} onChange={(e) => setMValue(e.target.value)} />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setMovModalOpen(false)}>
                      Cancelar
                    </Button>
                    <Button onClick={handleAddMovable}>Salvar Bem</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>

            {movables.length === 0 ? (
              <div className="py-10 text-center text-xs text-muted-foreground space-y-2">
                <Truck className="mx-auto size-8 text-muted-foreground/40" />
                <p className="font-semibold text-foreground">Nenhum bem móvel registrado.</p>
                <p>Cadastre veículos, computadores e máquinas patrimoniadas.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Identificação</TableHead>
                    <TableHead>Plaqueta / Tag</TableHead>
                    <TableHead>Categoria</TableHead>
                    <TableHead>Data Cadastro</TableHead>
                    <TableHead className="text-right">Valor Estimado</TableHead>
                    <TableHead className="text-right">Ação</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {movables.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell className="font-medium">{m.name}</TableCell>
                      <TableCell className="num font-mono text-xs text-primary">{m.tag}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-xs">
                          {m.category}
                        </Badge>
                      </TableCell>
                      <TableCell className="num text-xs text-muted-foreground">{m.acquisitionDate}</TableCell>
                      <TableCell className="num text-right font-bold">{brl(m.value)}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 px-2 text-destructive hover:bg-destructive/10"
                          onClick={() => handleDeleteMovable(m.id)}
                          title="Excluir bem"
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
        </TabsContent>

        {/* ABA 3: CONTROLE DE ESTOQUE */}
        <TabsContent value="estoque" className="space-y-4">
          <div className="panel p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-bold">Almoxarifado & Controle de Estoque</h3>
                <p className="text-xs text-muted-foreground">Posição de materiais, insumos e mercadorias</p>
              </div>
              <Dialog open={invModalOpen} onOpenChange={setInvModalOpen}>
                <DialogTrigger asChild>
                  <Button size="sm">
                    <Plus className="size-4" /> Novo Item no Estoque
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Adicionar ao Estoque</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-3 py-2">
                    <div className="space-y-1">
                      <Label>Descrição do Produto / Insumo *</Label>
                      <Input
                        placeholder="Ex: Semente de Soja ou Material"
                        value={iName}
                        onChange={(e) => setIName(e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label>Código / SKU</Label>
                        <Input placeholder="SKU-1001" value={iSku} onChange={(e) => setISku(e.target.value)} />
                      </div>
                      <div className="space-y-1">
                        <Label>Quantidade em Estoque</Label>
                        <Input type="number" value={iQty} onChange={(e) => setIQty(e.target.value)} />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label>Custo Unitário (R$)</Label>
                      <Input placeholder="R$ 50,00" value={iCost} onChange={(e) => setICost(e.target.value)} />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setInvModalOpen(false)}>
                      Cancelar
                    </Button>
                    <Button onClick={handleAddInventory}>Salvar no Estoque</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>

            {inventory.length === 0 ? (
              <div className="py-10 text-center text-xs text-muted-foreground space-y-2">
                <Package className="mx-auto size-8 text-muted-foreground/40" />
                <p className="font-semibold text-foreground">Almoxarifado vazio.</p>
                <p>Adicione materiais e insumos para controle de posição e custo.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>SKU</TableHead>
                    <TableHead>Item / Material</TableHead>
                    <TableHead className="text-right">Quantidade</TableHead>
                    <TableHead className="text-right">Custo Unitário</TableHead>
                    <TableHead className="text-right">Total em Estoque</TableHead>
                    <TableHead className="text-right">Ação</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inventory.map((inv) => (
                    <TableRow key={inv.id}>
                      <TableCell className="font-mono text-xs text-muted-foreground">{inv.sku}</TableCell>
                      <TableCell className="font-medium">{inv.name}</TableCell>
                      <TableCell className="num text-right font-semibold">
                        {inv.qty} {inv.unit}
                      </TableCell>
                      <TableCell className="num text-right text-muted-foreground">{brl(inv.unitCost)}</TableCell>
                      <TableCell className="num text-right font-bold text-emerald-600">
                        {brl(inv.qty * inv.unitCost)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 px-2 text-destructive hover:bg-destructive/10"
                          onClick={() => handleDeleteInventory(inv.id)}
                          title="Excluir item"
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
        </TabsContent>
      </Tabs>

      {/* DIÁLOGO DE CONFIRMAÇÃO PARA EXCLUSÃO DE IMÓVEL */}
      <AlertDialog open={!!propToDelete} onOpenChange={(open) => !open && setPropToDelete(null)}>
        <AlertDialogContent className="bg-slate-900 border-slate-800 text-slate-100">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">Excluir imóvel "{propToDelete?.name}"?</AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400 text-xs">
              Esta ação removerá permanentemente o imóvel e todas as despesas recorrentes (IPTU, condomínio, luz)
              anexadas a ele.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-slate-800 bg-slate-800 text-slate-200">Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDeleteProperty} className="bg-destructive text-white font-bold">
              Sim, Excluir Imóvel
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}
