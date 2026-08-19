import { useState, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  FolderTree,
  Plus,
  Search,
  Tag,
  ArrowUpRight,
  ArrowDownLeft,
  Filter,
  CheckCircle2,
  SlidersHorizontal,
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

export const Route = createFileRoute("/categorias")({
  head: () => ({
    meta: [
      { title: "Plano de Contas & Categorias — BPO Flow" },
      {
        name: "description",
        content: "Plano de contas gerencial estruturado para BPO financeiro e agronegócio.",
      },
    ],
  }),
  component: CategoriasPage,
});

type BpoCategory = {
  id: string;
  code: string;
  name: string;
  group: string;
  type: "receita" | "despesa";
  dreLine: string;
  active: boolean;
};

const initialBpoCategories: BpoCategory[] = [
  // 1.0 RECEITAS OPERACIONAIS
  {
    id: "c-101",
    code: "1.01.001",
    group: "1.0 Receita Operacional",
    name: "Prestação de Serviços / BPO",
    type: "receita",
    dreLine: "Receita Bruta",
    active: true,
  },
  {
    id: "c-102",
    code: "1.01.002",
    group: "1.0 Receita Operacional",
    name: "Venda de Grãos (Soja / Milho)",
    type: "receita",
    dreLine: "Receita Bruta",
    active: true,
  },
  {
    id: "c-103",
    code: "1.01.003",
    group: "1.0 Receita Operacional",
    name: "Venda de Gado / Pecuária",
    type: "receita",
    dreLine: "Receita Bruta",
    active: true,
  },
  {
    id: "c-104",
    code: "1.01.004",
    group: "1.0 Receita Operacional",
    name: "Venda de Mercadorias / Varejo",
    type: "receita",
    dreLine: "Receita Bruta",
    active: true,
  },
  {
    id: "c-105",
    code: "1.01.005",
    group: "1.0 Receita Operacional",
    name: "Arrendamentos Rurais Recebidos",
    type: "receita",
    dreLine: "Receita Bruta",
    active: true,
  },

  // 2.0 CUSTOS DIRETOS & AGRO
  {
    id: "c-201",
    code: "2.01.001",
    group: "2.0 Custos Diretos & Insumos",
    name: "Insumos, Sementes & Fertilizantes",
    type: "despesa",
    dreLine: "Custos Operacionais",
    active: true,
  },
  {
    id: "c-202",
    code: "2.01.002",
    group: "2.0 Custos Diretos & Insumos",
    name: "Defensivos Agrícolas",
    type: "despesa",
    dreLine: "Custos Operacionais",
    active: true,
  },
  {
    id: "c-203",
    code: "2.01.003",
    group: "2.0 Custos Diretos & Insumos",
    name: "Combustíveis & Lubrificantes (Máquinas)",
    type: "despesa",
    dreLine: "Custos Operacionais",
    active: true,
  },
  {
    id: "c-204",
    code: "2.01.004",
    group: "2.0 Custos Diretos & Insumos",
    name: "Arrendamentos Agrícolas Pagos",
    type: "despesa",
    dreLine: "Custos Operacionais",
    active: true,
  },
  {
    id: "c-205",
    code: "2.01.005",
    group: "2.0 Custos Diretos & Insumos",
    name: "Fretes & Armazenagem de Grãos",
    type: "despesa",
    dreLine: "Custos Operacionais",
    active: true,
  },
  {
    id: "c-206",
    code: "2.01.006",
    group: "2.0 Custos Diretos & Insumos",
    name: "Mercadorias para Revenda (CMV)",
    type: "despesa",
    dreLine: "Custos Operacionais",
    active: true,
  },

  // 3.0 DESPESAS OPERACIONAIS & UTILIDADES
  {
    id: "c-301",
    code: "3.01.001",
    group: "3.0 Despesas Operacionais & Utilidades",
    name: "Energia Elétrica (Sede / Fazenda)",
    type: "despesa",
    dreLine: "Despesas Administrativas",
    active: true,
  },
  {
    id: "c-302",
    code: "3.01.002",
    group: "3.0 Despesas Operacionais & Utilidades",
    name: "Água & Saneamento",
    type: "despesa",
    dreLine: "Despesas Administrativas",
    active: true,
  },
  {
    id: "c-303",
    code: "3.01.003",
    group: "3.0 Despesas Operacionais & Utilidades",
    name: "Internet Banda Larga & Telefonia",
    type: "despesa",
    dreLine: "Despesas Administrativas",
    active: true,
  },
  {
    id: "c-304",
    code: "3.01.004",
    group: "3.0 Despesas Operacionais & Utilidades",
    name: "Aluguel & Condomínio Comercial",
    type: "despesa",
    dreLine: "Despesas Administrativas",
    active: true,
  },
  {
    id: "c-305",
    code: "3.01.005",
    group: "3.0 Despesas Operacionais & Utilidades",
    name: "Manutenção Predial & Maquinários",
    type: "despesa",
    dreLine: "Despesas Administrativas",
    active: true,
  },
  {
    id: "c-306",
    code: "3.01.006",
    group: "3.0 Despesas Operacionais & Utilidades",
    name: "Softwares, SaaS & Licenças de TI",
    type: "despesa",
    dreLine: "Despesas Administrativas",
    active: true,
  },
  {
    id: "c-307",
    code: "3.01.007",
    group: "3.0 Despesas Operacionais & Utilidades",
    name: "Marketing, Tráfego Pago & Mídias",
    type: "despesa",
    dreLine: "Despesas Administrativas",
    active: true,
  },

  // 4.0 PESSOAL & PRÓ-LABORE
  {
    id: "c-401",
    code: "4.01.001",
    group: "4.0 Despesas com Pessoal & Sócios",
    name: "Salários & Ordenados da Equipe",
    type: "despesa",
    dreLine: "Despesas com Pessoal",
    active: true,
  },
  {
    id: "c-402",
    code: "4.01.002",
    group: "4.0 Despesas com Pessoal & Sócios",
    name: "Encargos Trabalhistas (FGTS / INSS)",
    type: "despesa",
    dreLine: "Despesas com Pessoal",
    active: true,
  },
  {
    id: "c-403",
    code: "4.01.003",
    group: "4.0 Despesas com Pessoal & Sócios",
    name: "Benefícios (VR, VT, Plano de Saúde)",
    type: "despesa",
    dreLine: "Despesas com Pessoal",
    active: true,
  },
  {
    id: "c-404",
    code: "4.01.004",
    group: "4.0 Despesas com Pessoal & Sócios",
    name: "Pró-Labore dos Sócios / Titular",
    type: "despesa",
    dreLine: "Despesas com Pessoal",
    active: true,
  },

  // 5.0 TRIBUTOS & IMPOSTOS
  {
    id: "c-501",
    code: "5.01.001",
    group: "5.0 Tributos & Taxas Públicas",
    name: "Simples Nacional (DAS)",
    type: "despesa",
    dreLine: "Impostos sobre Faturamento",
    active: true,
  },
  {
    id: "c-502",
    code: "5.01.002",
    group: "5.0 Tributos & Taxas Públicas",
    name: "IRPJ & CSLL (Lucro Presumido/Real)",
    type: "despesa",
    dreLine: "Tributos",
    active: true,
  },
  {
    id: "c-503",
    code: "5.01.003",
    group: "5.0 Tributos & Taxas Públicas",
    name: "ITR (Imposto Territorial Rural)",
    type: "despesa",
    dreLine: "Tributos",
    active: true,
  },
  {
    id: "c-504",
    code: "5.01.004",
    group: "5.0 Tributos & Taxas Públicas",
    name: "IPTU & Taxas Municipais",
    type: "despesa",
    dreLine: "Tributos",
    active: true,
  },

  // 6.0 RESULTADO FINANCEIRO
  {
    id: "c-601",
    code: "6.01.001",
    group: "6.0 Resultado Financeiro",
    name: "Tarifas & Taxas Bancárias / TED / Pix",
    type: "despesa",
    dreLine: "Despesas Financeiras",
    active: true,
  },
  {
    id: "c-602",
    code: "6.01.002",
    group: "6.0 Resultado Financeiro",
    name: "Juros de Empréstimos & Financiamento Rural",
    type: "despesa",
    dreLine: "Despesas Financeiras",
    active: true,
  },
  {
    id: "c-603",
    code: "6.01.003",
    group: "6.0 Resultado Financeiro",
    name: "Rendimentos de Aplicações & LCI / CDI",
    type: "receita",
    dreLine: "Receitas Financeiras",
    active: true,
  },
];

export function CategoriasPage() {
  const { client } = useActiveClient();
  const [categories, setCategories] = useState<BpoCategory[]>(initialBpoCategories);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<"todos" | "receita" | "despesa">("todos");
  const [modalOpen, setModalOpen] = useState(false);

  // Nova Categoria Form
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [group, setGroup] = useState("3.0 Despesas Operacionais & Utilidades");
  const [type, setType] = useState<"receita" | "despesa">("despesa");
  const [dreLine, setDreLine] = useState("Despesas Administrativas");

  const filtered = useMemo(() => {
    return categories.filter((c) => {
      const matchText =
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.code.includes(search) ||
        c.group.toLowerCase().includes(search.toLowerCase());
      const matchType = filterType === "todos" || c.type === filterType;
      return matchText && matchType;
    });
  }, [categories, search, filterType]);

  const groups = useMemo(() => {
    const map = new Map<string, BpoCategory[]>();
    filtered.forEach((c) => {
      if (!map.has(c.group)) map.set(c.group, []);
      map.get(c.group)!.push(c);
    });
    return Array.from(map.entries());
  }, [filtered]);

  const handleAddCategory = () => {
    if (!name.trim()) {
      toast.error("Informe o nome da categoria.");
      return;
    }
    const newCat: BpoCategory = {
      id: `cat-${Date.now()}`,
      code: code.trim() || `3.01.${Math.floor(Math.random() * 900 + 100)}`,
      name: name.trim(),
      group,
      type,
      dreLine,
      active: true,
    };
    setCategories((prev) => [...prev, newCat]);
    toast.success(`Categoria "${newCat.name}" adicionada ao plano de contas!`);
    setName("");
    setCode("");
    setModalOpen(false);
  };

  return (
    <AppShell
      title="Plano de Contas Gerencial (BPO)"
      subtitle={`Categorização analítica e impacto no DRE · Cliente: ${client.name}`}
      actions={
        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="size-4" /> Nova Categoria
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Adicionar Categoria ao Plano de Contas</DialogTitle>
              <DialogDescription>Cadastre uma nova conta gerencial vinculada à estrutura de DRE.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="grid grid-cols-2 gap-3">
                <Button
                  type="button"
                  variant={type === "despesa" ? "default" : "outline"}
                  onClick={() => setType("despesa")}
                >
                  <ArrowUpRight className="size-4 text-destructive" /> Despesa
                </Button>
                <Button
                  type="button"
                  variant={type === "receita" ? "default" : "outline"}
                  onClick={() => setType("receita")}
                >
                  <ArrowDownLeft className="size-4 text-success" /> Receita
                </Button>
              </div>

              <div className="space-y-1.5">
                <Label>Nome da Categoria *</Label>
                <Input
                  placeholder="Ex: Consultoria Agronômica"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Código Hierárquico</Label>
                  <Input placeholder="Ex: 3.01.008" value={code} onChange={(e) => setCode(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Grupo Principal</Label>
                  <Select value={group} onValueChange={setGroup}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1.0 Receita Operacional">1.0 Receitas</SelectItem>
                      <SelectItem value="2.0 Custos Diretos & Insumos">2.0 Custos & Insumos</SelectItem>
                      <SelectItem value="3.0 Despesas Operacionais & Utilidades">3.0 Despesas & Utilidades</SelectItem>
                      <SelectItem value="4.0 Despesas com Pessoal & Sócios">4.0 Pessoal & Sócios</SelectItem>
                      <SelectItem value="5.0 Tributos & Taxas Públicas">5.0 Tributos</SelectItem>
                      <SelectItem value="6.0 Resultado Financeiro">6.0 Financeiro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setModalOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleAddCategory}>Salvar Categoria</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      }
    >
      <div className="space-y-6">
        {/* BUSCA E FILTROS */}
        <div className="panel p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[16rem]">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar categoria por código, nome ou grupo..."
              className="pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant={filterType === "todos" ? "default" : "outline"}
              onClick={() => setFilterType("todos")}
            >
              Todas ({categories.length})
            </Button>
            <Button
              size="sm"
              variant={filterType === "receita" ? "default" : "outline"}
              onClick={() => setFilterType("receita")}
            >
              Receitas
            </Button>
            <Button
              size="sm"
              variant={filterType === "despesa" ? "default" : "outline"}
              onClick={() => setFilterType("despesa")}
            >
              Despesas & Custos
            </Button>
          </div>
        </div>

        {/* LISTAGEM AGRUPADA DAS CATEGORIAS */}
        <div className="space-y-4">
          {groups.map(([grpName, items]) => (
            <div key={grpName} className="panel overflow-hidden border border-border">
              <div className="bg-secondary/40 px-5 py-3 border-b border-border flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                  <FolderTree className="size-4 text-primary" /> {grpName}
                </span>
                <Badge variant="outline" className="text-[10px]">
                  {items.length} subcategorias
                </Badge>
              </div>

              <div className="divide-y divide-border/60">
                {items.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between px-5 py-3 text-sm hover:bg-secondary/30 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="num text-xs font-mono text-muted-foreground w-20">{cat.code}</span>
                      <span className="font-medium text-foreground">{cat.name}</span>
                    </div>

                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="text-[11px] text-muted-foreground">
                        Linha DRE: {cat.dreLine}
                      </Badge>
                      <Badge
                        variant={cat.type === "receita" ? "default" : "secondary"}
                        className={`text-[10px] ${
                          cat.type === "receita"
                            ? "bg-success/15 text-success border-success/30"
                            : "bg-secondary text-muted-foreground"
                        }`}
                      >
                        {cat.type === "receita" ? "+ Receita" : "- Despesa"}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
