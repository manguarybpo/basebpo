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
  Pencil,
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
import { useAuth } from "@/context/auth-context";
import { brl, dateBR } from "@/lib/format";
import {
  deleteInventoryItem,
  deleteMovableAsset,
  deleteProperty,
  deletePropertyExpense,
  fetchInventoryItems,
  fetchMovableAssets,
  fetchProperties,
  insertInventoryItem,
  insertMovableAsset,
  insertProperty,
  insertPropertyExpense,
  updateInventoryItem,
  updateMovableAsset,
  updateProperty,
  updatePropertyExpense,
} from "@/lib/remote";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const Route = createFileRoute("/imoveis")({
  head: () => ({
    meta: [
      { title: "Gestão de Patrimônio & Imóveis — BPO Flow" },
      {
        name: "description",
        content: "Gestão completa e edição de imóveis, despesas recorrentes, bens e estoque.",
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
  /** true quando a despesa foi rateada com terceiro via Obrigações — excluída do
   * Calendário Financeiro pra não ser somada em paralelo à parcela própria. */
  isSplit?: boolean | undefined;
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
  const { user: authUser } = useAuth();

  const [properties, setProperties] = useState<Property[]>([]);
  const [movables, setMovables] = useState<MovableAsset[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);

  useEffect(() => {
    if (!authUser) {
      setProperties([]);
      setMovables([]);
      setInventory([]);
      return;
    }
    let active = true;
    void Promise.all([
      fetchProperties(client.id),
      fetchMovableAssets(client.id),
      fetchInventoryItems(client.id),
    ])
      .then(([props, movs, inv]) => {
        if (!active) return;
        setProperties(props);
        setMovables(movs);
        setInventory(inv);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [authUser?.id, client.id]);

  const [selectedPropId, setSelectedPropId] = useState<string>(properties[0]?.id || "");
  const [propModalOpen, setPropModalOpen] = useState(false);
  const [expModalOpen, setExpModalOpen] = useState(false);
  const [movModalOpen, setMovModalOpen] = useState(false);
  const [invModalOpen, setInvModalOpen] = useState(false);

  // Estados de Edição
  const [editingProp, setEditingProp] = useState<Property | null>(null);
  const [editingExp, setEditingExp] = useState<PropertyExpense | null>(null);
  const [editingMovable, setEditingMovable] = useState<MovableAsset | null>(null);
  const [editingInv, setEditingInv] = useState<InventoryItem | null>(null);
  const [propToDelete, setPropToDelete] = useState<Property | null>(null);

  // Form states - Imóvel
  const [pName, setPName] = useState("");
  const [pType, setPType] = useState<Property["type"]>("comercial");
  const [pAddress, setPAddress] = useState("");
  const [pValue, setPValue] = useState("");

  // Form states - Despesa de Imóvel
  const [eDesc, setEDesc] = useState("");
  const [eCat, setECat] = useState("Condomínio");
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
    return (
      acc +
      (p.expenses || []).reduce(
        (s, e) => s + (e.frequency === "mensal" ? e.amount : e.amount / 12),
        0,
      )
    );
  }, 0);
  const totalEstoque = inventory.reduce((acc, i) => acc + i.qty * i.unitCost, 0);

  // 1. Cadastrar ou Editar Imóvel
  const handleSaveProperty = async () => {
    if (!pName.trim()) {
      toast.error("Informe o nome do imóvel.");
      return;
    }
    const marketVal = Number(pValue.replace(/\D/g, "")) || 350000;

    if (editingProp) {
      const patch = {
        name: pName.trim(),
        type: pType,
        address: pAddress.trim(),
        market_value: marketVal,
      };
      setProperties((prev) =>
        prev.map((p) =>
          p.id === editingProp.id
            ? {
                ...p,
                name: patch.name,
                type: pType,
                address: patch.address,
                marketValue: marketVal,
              }
            : p,
        ),
      );
      try {
        await updateProperty(editingProp.id, patch);
        toast.success(`Imóvel "${pName}" atualizado com sucesso!`);
      } catch (err) {
        console.error("[imoveis] updateProperty falhou:", err);
        toast.error("Erro ao atualizar imóvel.");
      }
      setEditingProp(null);
    } else {
      try {
        const newProp = await insertProperty({
          clientId: client.id,
          name: pName.trim(),
          type: pType,
          usage: "proprio",
          city: client.city || "Palmas / TO",
          address: pAddress.trim() || "Endereço não informado",
          area: 100,
          marketValue: marketVal,
        });
        // Confirma a persistência re-buscando do servidor em vez de confiar
        // apenas na resposta otimista do insert.
        const freshProps = await fetchProperties(client.id);
        setProperties(freshProps);
        setSelectedPropId(newProp.id);
        toast.success(`Imóvel "${newProp.name}" cadastrado!`);
      } catch (err) {
        console.error("[imoveis] insertProperty falhou:", err);
        toast.error("Erro ao cadastrar imóvel.");
      }
      setPropModalOpen(false);
    }
    setPName("");
    setPAddress("");
    setPValue("");
  };

  const openEditPropertyModal = (p: Property) => {
    setEditingProp(p);
    setPName(p.name);
    setPType(p.type);
    setPAddress(p.address);
    setPValue(String(p.marketValue));
  };

  // 2. Excluir Imóvel
  const handleConfirmDeleteProperty = () => {
    if (!propToDelete) return;
    setProperties((prev) => prev.filter((p) => p.id !== propToDelete.id));
    if (selectedPropId === propToDelete.id) {
      setSelectedPropId(properties.find((p) => p.id !== propToDelete.id)?.id || "");
    }
    deleteProperty(propToDelete.id).catch((err) => {
      console.error("[imoveis] deleteProperty falhou:", err);
      toast.error("Erro ao excluir imóvel.");
    });
    toast.success(`Imóvel "${propToDelete.name}" e despesas excluídos!`);
    setPropToDelete(null);
  };

  // 3. Cadastrar ou Editar Despesa de Imóvel
  const handleSaveExpense = async () => {
    if (!currentProperty) {
      toast.error("Selecione um imóvel.");
      return;
    }
    if (!eDesc.trim() || !eAmount) {
      toast.error("Preencha descrição e valor.");
      return;
    }
    const amountVal = Number(eAmount.replace(/\D/g, "")) / 100 || 100;

    if (editingExp) {
      const patch = {
        description: eDesc.trim(),
        category: eCat,
        amount: amountVal,
        frequency: eFreq,
        due_day: Number(eDueDay) || 10,
      };
      setProperties((prev) =>
        prev.map((p) =>
          p.id === currentProperty.id
            ? {
                ...p,
                expenses: p.expenses.map((exp) =>
                  exp.id === editingExp.id
                    ? {
                        ...exp,
                        description: patch.description,
                        category: eCat,
                        amount: amountVal,
                        frequency: eFreq,
                        dueDay: patch.due_day,
                      }
                    : exp,
                ),
              }
            : p,
        ),
      );
      try {
        await updatePropertyExpense(editingExp.id, patch);
        toast.success("Despesa do imóvel atualizada!");
      } catch (err) {
        console.error("[imoveis] updatePropertyExpense falhou:", err);
        toast.error("Erro ao atualizar despesa.");
      }
      setEditingExp(null);
    } else {
      try {
        await insertPropertyExpense(currentProperty.id, client.id, {
          description: eDesc.trim(),
          category: eCat,
          amount: amountVal,
          frequency: eFreq,
          dueDay: Number(eDueDay) || 10,
        });
        // Confirma a persistência re-buscando do servidor em vez de confiar
        // apenas na resposta otimista do insert.
        const freshProps = await fetchProperties(client.id);
        setProperties(freshProps);
        toast.success(`Despesa vinculada a ${currentProperty.name}!`);
      } catch (err) {
        console.error("[imoveis] insertPropertyExpense falhou:", err);
        toast.error("Erro ao cadastrar despesa.");
      }
      setExpModalOpen(false);
    }
    setEDesc("");
    setEAmount("");
  };

  const openEditExpenseModal = (exp: PropertyExpense) => {
    setEditingExp(exp);
    setEDesc(exp.description);
    setECat(exp.category);
    setEAmount(String(exp.amount));
    setEFreq(exp.frequency);
    setEDueDay(String(exp.dueDay));
  };

  // 4. Excluir Despesa do Imóvel
  const handleDeleteExpense = (expenseId: string) => {
    if (!currentProperty) return;
    setProperties((prev) =>
      prev.map((p) =>
        p.id === currentProperty.id
          ? { ...p, expenses: p.expenses.filter((e) => e.id !== expenseId) }
          : p,
      ),
    );
    deletePropertyExpense(expenseId).catch((err) => {
      console.error("[imoveis] deletePropertyExpense falhou:", err);
      toast.error("Erro ao remover despesa.");
    });
    toast.info("Despesa removida do imóvel.");
  };

  // 5. Cadastrar ou Editar Bem Móvel
  const handleSaveMovable = async () => {
    if (!mName.trim()) {
      toast.error("Informe o nome do bem.");
      return;
    }
    const val = Number(mValue.replace(/\D/g, "")) || 1000;

    if (editingMovable) {
      setMovables((prev) =>
        prev.map((m) =>
          m.id === editingMovable.id
            ? { ...m, name: mName.trim(), category: mCat, tag: mTag.trim(), value: val }
            : m,
        ),
      );
      try {
        await updateMovableAsset(editingMovable.id, {
          name: mName.trim(),
          category: mCat,
          tag: mTag.trim(),
          value: val,
        });
        toast.success("Bem móvel atualizado!");
      } catch (err) {
        console.error("[imoveis] updateMovableAsset falhou:", err);
        toast.error("Erro ao atualizar bem móvel.");
      }
      setEditingMovable(null);
    } else {
      try {
        const newM = await insertMovableAsset({
          clientId: client.id,
          name: mName.trim(),
          category: mCat,
          tag: mTag.trim() || `PAT-00${Math.floor(Math.random() * 80 + 10)}`,
          acquisitionDate: dateBR(new Date().toISOString().slice(0, 10)),
          value: val,
          status: "ativo",
        });
        setMovables((prev) => [...prev, newM]);
        toast.success(`Bem "${newM.name}" cadastrado!`);
      } catch (err) {
        console.error("[imoveis] insertMovableAsset falhou:", err);
        toast.error("Erro ao cadastrar bem móvel.");
      }
      setMovModalOpen(false);
    }
    setMName("");
    setMTag("");
    setMValue("");
  };

  const openEditMovableModal = (m: MovableAsset) => {
    setEditingMovable(m);
    setMName(m.name);
    setMCat(m.category);
    setMTag(m.tag);
    setMValue(String(m.value));
  };

  const handleDeleteMovable = (movableId: string) => {
    setMovables((prev) => prev.filter((m) => m.id !== movableId));
    deleteMovableAsset(movableId).catch((err) => {
      console.error("[imoveis] deleteMovableAsset falhou:", err);
      toast.error("Erro ao excluir bem móvel.");
    });
    toast.success("Bem móvel excluído!");
  };

  // 6. Cadastrar ou Editar Item de Estoque
  const handleSaveInventory = async () => {
    if (!iName.trim()) {
      toast.error("Informe o item.");
      return;
    }
    const cost = Number(iCost.replace(/\D/g, "")) / 100 || 50;
    const qtyVal = Number(iQty) || 1;

    if (editingInv) {
      setInventory((prev) =>
        prev.map((inv) =>
          inv.id === editingInv.id
            ? { ...inv, sku: iSku.trim(), name: iName.trim(), qty: qtyVal, unitCost: cost }
            : inv,
        ),
      );
      try {
        await updateInventoryItem(editingInv.id, {
          sku: iSku.trim(),
          name: iName.trim(),
          qty: qtyVal,
          unit_cost: cost,
        });
        toast.success("Item do estoque atualizado!");
      } catch (err) {
        console.error("[imoveis] updateInventoryItem falhou:", err);
        toast.error("Erro ao atualizar item do estoque.");
      }
      setEditingInv(null);
    } else {
      try {
        const newInv = await insertInventoryItem({
          clientId: client.id,
          sku: iSku.trim() || `SKU-${Math.floor(Math.random() * 800 + 100)}`,
          name: iName.trim(),
          category: "Geral",
          qty: qtyVal,
          minQty: 2,
          unit: "un",
          unitCost: cost,
        });
        setInventory((prev) => [...prev, newInv]);
        toast.success(`Item "${newInv.name}" adicionado ao estoque!`);
      } catch (err) {
        console.error("[imoveis] insertInventoryItem falhou:", err);
        toast.error("Erro ao adicionar item ao estoque.");
      }
      setInvModalOpen(false);
    }
    setIName("");
    setISku("");
    setIQty("1");
    setICost("");
  };

  const openEditInventoryModal = (inv: InventoryItem) => {
    setEditingInv(inv);
    setIName(inv.name);
    setISku(inv.sku);
    setIQty(String(inv.qty));
    setICost(String(inv.unitCost));
  };

  const handleDeleteInventory = (itemId: string) => {
    setInventory((prev) => prev.filter((i) => i.id !== itemId));
    deleteInventoryItem(itemId).catch((err) => {
      console.error("[imoveis] deleteInventoryItem falhou:", err);
      toast.error("Erro ao remover item do estoque.");
    });
    toast.success("Item removido do estoque!");
  };

  return (
    <AppShell
      title="Gestão de Imóveis & Despesas Recorrentes"
      subtitle={`Patrimônio, contas fixas e estoque · Cliente: ${client.name}`}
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
                  <Input
                    placeholder="R$ 500.000,00"
                    value={pValue}
                    onChange={(e) => setPValue(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label>Endereço Completo</Label>
                <Input
                  placeholder="Rua, número e bairro"
                  value={pAddress}
                  onChange={(e) => setPAddress(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setPropModalOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleSaveProperty}>Salvar Imóvel</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      }
    >
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="panel p-5 space-y-1">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Patrimônio Imobiliário
          </p>
          <p className="text-2xl font-bold num text-foreground">{brl(totalPatrimonioImoveis)}</p>
          <p className="text-xs text-muted-foreground">{properties.length} imóveis cadastrados</p>
        </div>
        <div className="panel p-5 space-y-1">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Despesas Fixas / Mês
          </p>
          <p className="text-2xl font-bold num text-destructive">
            {brl(totalDespesasFixasMensais)}
          </p>
          <p className="text-xs text-muted-foreground">IPTU, Condomínio, Energia, Água, Aluguel</p>
        </div>
        <div className="panel p-5 space-y-1">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Posição de Estoque
          </p>
          <p className="text-2xl font-bold num text-emerald-600">{brl(totalEstoque)}</p>
          <p className="text-xs text-muted-foreground">{inventory.length} itens no almoxarifado</p>
        </div>
      </section>

      <Tabs defaultValue="imoveis" className="space-y-4">
        <TabsList className="bg-secondary/60 p-1">
          <TabsTrigger value="imoveis" className="text-xs font-semibold px-4">
            <Building2 className="size-3.5 mr-1.5" /> Gestão de Imóveis & Despesas (
            {properties.length})
          </TabsTrigger>
          <TabsTrigger value="moveis" className="text-xs font-semibold px-4">
            <Truck className="size-3.5 mr-1.5" /> Bens Móveis & Maquinários ({movables.length})
          </TabsTrigger>
          <TabsTrigger value="estoque" className="text-xs font-semibold px-4">
            <Package className="size-3.5 mr-1.5" /> Controle de Estoque ({inventory.length})
          </TabsTrigger>
        </TabsList>

        {/* ABA 1: IMÓVEIS E DESPESAS */}
        <TabsContent value="imoveis" className="space-y-6">
          {properties.length === 0 ? (
            <div className="panel p-12 text-center text-sm text-muted-foreground space-y-3">
              <Building2 className="mx-auto size-9 text-muted-foreground/40" />
              <p className="font-semibold text-foreground">
                Nenhum imóvel cadastrado para {client.name}.
              </p>
              <Button size="sm" onClick={() => setPropModalOpen(true)}>
                <Plus className="size-4" /> Cadastrar Primeiro Imóvel
              </Button>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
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
                        <p className="font-bold text-sm text-foreground truncate">{p.name}</p>
                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="size-7 p-0 text-muted-foreground hover:text-primary"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditPropertyModal(p);
                            }}
                            title="Editar Imóvel"
                          >
                            <Pencil className="size-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="size-7 p-0 text-muted-foreground hover:text-destructive"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPropToDelete(p);
                            }}
                            title="Excluir Imóvel"
                          >
                            <Trash2 className="size-3" />
                          </Button>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 truncate">{p.address}</p>
                      <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2 text-xs">
                        <span className="text-muted-foreground">Despesas / Mês:</span>
                        <strong className="num text-destructive font-semibold">
                          {brl(totalCost)}
                        </strong>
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
                        {currentProperty.address} · Valor de Mercado:{" "}
                        <strong className="text-foreground num">
                          {brl(currentProperty.marketValue)}
                        </strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditPropertyModal(currentProperty)}
                      >
                        <Pencil className="size-3.5 mr-1" /> Editar Imóvel
                      </Button>

                      <Dialog open={expModalOpen} onOpenChange={setExpModalOpen}>
                        <DialogTrigger asChild>
                          <Button size="sm">
                            <Receipt className="size-4" /> Anexar Despesa Fixa
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md">
                          <DialogHeader>
                            <DialogTitle>Anexar Despesa Recorrente</DialogTitle>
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
                                    <SelectItem value="Energia Elétrica">
                                      Energia Elétrica
                                    </SelectItem>
                                    <SelectItem value="Água & Esgoto">Água & Esgoto</SelectItem>
                                    <SelectItem value="Aluguel">Aluguel</SelectItem>
                                    <SelectItem value="Seguro Predial">Seguro Predial</SelectItem>
                                    <SelectItem value="Manutenção Predial">
                                      Manutenção Predial
                                    </SelectItem>
                                    <SelectItem value="Internet & Telefonia">
                                      Internet & Telefonia
                                    </SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-1">
                                <Label>Valor Previsto (R$)</Label>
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
                                <Select
                                  value={eFreq}
                                  onValueChange={(v) => setEFreq(v as "mensal" | "anual")}
                                >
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
                            <Button onClick={handleSaveExpense}>Salvar Despesa</Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </header>

                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-foreground">
                      Despesas Fixas e Contas Vinculadas
                    </h3>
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
                            <TableHead className="text-right">Ações</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {currentProperty.expenses.map((exp) => (
                            <TableRow key={exp.id}>
                              <TableCell className="font-medium">
                                {exp.description}
                                {exp.isSplit && (
                                  <Badge
                                    variant="outline"
                                    className="ml-2 text-[10px] border-blue-500/30 text-blue-600"
                                  >
                                    Rateado
                                  </Badge>
                                )}
                              </TableCell>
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
                              <TableCell className="text-right space-x-1">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-8 px-2 text-primary"
                                  onClick={() => openEditExpenseModal(exp)}
                                >
                                  <Pencil className="size-3.5" />
                                </Button>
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
        </TabsContent>

        {/* ABA 2: BENS MÓVEIS */}
        <TabsContent value="moveis" className="space-y-4">
          <div className="panel p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-bold">Bens Móveis, Veículos & Equipamentos</h3>
                <p className="text-xs text-muted-foreground">
                  Controle de patrimônio, tombamento e valores
                </p>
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
                        <Select
                          value={mCat}
                          onValueChange={(v) => setMCat(v as MovableAsset["category"])}
                        >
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
                        <Input
                          placeholder="PAT-0045"
                          value={mTag}
                          onChange={(e) => setMTag(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label>Valor Estimado (R$)</Label>
                      <Input
                        placeholder="R$ 15.000,00"
                        value={mValue}
                        onChange={(e) => setMValue(e.target.value)}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setMovModalOpen(false)}>
                      Cancelar
                    </Button>
                    <Button onClick={handleSaveMovable}>Salvar Bem</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>

            {movables.length === 0 ? (
              <div className="py-10 text-center text-xs text-muted-foreground space-y-2">
                <Truck className="mx-auto size-8 text-muted-foreground/40" />
                <p className="font-semibold text-foreground">Nenhum bem móvel registrado.</p>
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
                    <TableHead className="text-right">Ações</TableHead>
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
                      <TableCell className="num text-xs text-muted-foreground">
                        {m.acquisitionDate}
                      </TableCell>
                      <TableCell className="num text-right font-bold">{brl(m.value)}</TableCell>
                      <TableCell className="text-right space-x-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 px-2 text-primary"
                          onClick={() => openEditMovableModal(m)}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 px-2 text-destructive"
                          onClick={() => handleDeleteMovable(m.id)}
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

        {/* ABA 3: ESTOQUE */}
        <TabsContent value="estoque" className="space-y-4">
          <div className="panel p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-bold">Almoxarifado & Controle de Estoque</h3>
                <p className="text-xs text-muted-foreground">
                  Posição de materiais, insumos e mercadorias
                </p>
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
                        <Input
                          placeholder="SKU-1001"
                          value={iSku}
                          onChange={(e) => setISku(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>Quantidade</Label>
                        <Input
                          type="number"
                          value={iQty}
                          onChange={(e) => setIQty(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label>Custo Unitário (R$)</Label>
                      <Input
                        placeholder="R$ 50,00"
                        value={iCost}
                        onChange={(e) => setICost(e.target.value)}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setInvModalOpen(false)}>
                      Cancelar
                    </Button>
                    <Button onClick={handleSaveInventory}>Salvar</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>

            {inventory.length === 0 ? (
              <div className="py-10 text-center text-xs text-muted-foreground space-y-2">
                <Package className="mx-auto size-8 text-muted-foreground/40" />
                <p className="font-semibold text-foreground">Almoxarifado vazio.</p>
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
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inventory.map((inv) => (
                    <TableRow key={inv.id}>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {inv.sku}
                      </TableCell>
                      <TableCell className="font-medium">{inv.name}</TableCell>
                      <TableCell className="num text-right font-semibold">
                        {inv.qty} {inv.unit}
                      </TableCell>
                      <TableCell className="num text-right text-muted-foreground">
                        {brl(inv.unitCost)}
                      </TableCell>
                      <TableCell className="num text-right font-bold text-emerald-600">
                        {brl(inv.qty * inv.unitCost)}
                      </TableCell>
                      <TableCell className="text-right space-x-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 px-2 text-primary"
                          onClick={() => openEditInventoryModal(inv)}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 px-2 text-destructive"
                          onClick={() => handleDeleteInventory(inv.id)}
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

      {/* MODAL DE EDIÇÃO DE IMÓVEL */}
      <Dialog open={!!editingProp} onOpenChange={(open) => !open && setEditingProp(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Imóvel</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label>Nome do Imóvel</Label>
              <Input value={pName} onChange={(e) => setPName(e.target.value)} />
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
                    <SelectItem value="rural">Rural</SelectItem>
                    <SelectItem value="galpao">Galpão</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Valor Estimado</Label>
                <Input value={pValue} onChange={(e) => setPValue(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Endereço</Label>
              <Input value={pAddress} onChange={(e) => setPAddress(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingProp(null)}>
              Cancelar
            </Button>
            <Button onClick={handleSaveProperty}>Salvar Alterações</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL DE EDIÇÃO DE DESPESA */}
      <Dialog open={!!editingExp} onOpenChange={(open) => !open && setEditingExp(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Despesa Recorrente</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label>Descrição da Despesa</Label>
              <Input value={eDesc} onChange={(e) => setEDesc(e.target.value)} />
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
                <Label>Valor (R$)</Label>
                <Input value={eAmount} onChange={(e) => setEAmount(e.target.value)} />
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
            <Button variant="outline" onClick={() => setEditingExp(null)}>
              Cancelar
            </Button>
            <Button onClick={handleSaveExpense}>Salvar Alterações</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL DE EDIÇÃO DE BEM MÓVEL */}
      <Dialog open={!!editingMovable} onOpenChange={(open) => !open && setEditingMovable(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Bem Móvel</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label>Nome do Bem</Label>
              <Input value={mName} onChange={(e) => setMName(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>Categoria</Label>
                <Select value={mCat} onValueChange={(v) => setMCat(v as MovableAsset["category"])}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Veículo">Veículo</SelectItem>
                    <SelectItem value="Maquinário">Maquinário</SelectItem>
                    <SelectItem value="Equipamento TI">Equipamento TI</SelectItem>
                    <SelectItem value="Mobiliário">Mobiliário</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Plaqueta / Tag</Label>
                <Input value={mTag} onChange={(e) => setMTag(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Valor Estimado</Label>
              <Input value={mValue} onChange={(e) => setMValue(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingMovable(null)}>
              Cancelar
            </Button>
            <Button onClick={handleSaveMovable}>Salvar Alterações</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL DE EDIÇÃO DE ESTOQUE */}
      <Dialog open={!!editingInv} onOpenChange={(open) => !open && setEditingInv(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Item do Estoque</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label>Descrição do Item</Label>
              <Input value={iName} onChange={(e) => setIName(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>SKU / Código</Label>
                <Input value={iSku} onChange={(e) => setISku(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Quantidade</Label>
                <Input type="number" value={iQty} onChange={(e) => setIQty(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Custo Unitário (R$)</Label>
              <Input value={iCost} onChange={(e) => setICost(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingInv(null)}>
              Cancelar
            </Button>
            <Button onClick={handleSaveInventory}>Salvar Alterações</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL CONFIRMAÇÃO EXCLUSÃO DE IMÓVEL */}
      <AlertDialog open={!!propToDelete} onOpenChange={(open) => !open && setPropToDelete(null)}>
        <AlertDialogContent className="bg-slate-900 border-slate-800 text-slate-100">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">
              Excluir imóvel "{propToDelete?.name}"?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400 text-xs">
              Isso removerá permanentemente o imóvel e todas as despesas vinculadas a ele.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-slate-800 bg-slate-800 text-slate-200">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDeleteProperty}
              className="bg-destructive text-white font-bold"
            >
              Sim, Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}
