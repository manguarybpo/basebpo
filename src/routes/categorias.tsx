import { useState, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { FolderTree, Plus, Search, ArrowUpRight, ArrowDownLeft, Filter } from "lucide-react";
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
import { segments } from "@/lib/segments";

export const Route = createFileRoute("/categorias")({
  head: () => ({
    meta: [
      { title: "Plano de Contas & Categorias — BPO Flow" },
      {
        name: "description",
        content: "Plano de contas gerencial filtrado estritamente pelo nicho do cliente.",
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
  niche: "pessoal" | "agro" | "servicos" | "comercio" | "geral";
};

const allCategories: BpoCategory[] = [
  // FINANÇAS PESSOAIS (PESSOA FÍSICA)
  {
    id: "pf-101",
    code: "1.01",
    group: "Receitas Pessoais",
    name: "Salários & Remunerações",
    type: "receita",
    dreLine: "Receitas",
    niche: "pessoal",
  },
  {
    id: "pf-102",
    code: "1.02",
    group: "Receitas Pessoais",
    name: "Pró-Labore & Retiradas",
    type: "receita",
    dreLine: "Receitas",
    niche: "pessoal",
  },
  {
    id: "pf-103",
    code: "1.03",
    group: "Receitas Pessoais",
    name: "Rendimentos de Aplicações & Dividendos",
    type: "receita",
    dreLine: "Receitas",
    niche: "pessoal",
  },
  {
    id: "pf-201",
    code: "2.01",
    group: "Moradia & Casa",
    name: "Aluguel & Condomínio",
    type: "despesa",
    dreLine: "Moradia",
    niche: "pessoal",
  },
  {
    id: "pf-202",
    code: "2.02",
    group: "Moradia & Casa",
    name: "Energia Elétrica, Água & Gás",
    type: "despesa",
    dreLine: "Moradia",
    niche: "pessoal",
  },
  {
    id: "pf-203",
    code: "2.03",
    group: "Moradia & Casa",
    name: "Internet Fixa & Telefonia",
    type: "despesa",
    dreLine: "Moradia",
    niche: "pessoal",
  },
  {
    id: "pf-301",
    code: "3.01",
    group: "Alimentação & Mercado",
    name: "Supermercado Mensal",
    type: "despesa",
    dreLine: "Alimentação",
    niche: "pessoal",
  },
  {
    id: "pf-302",
    code: "3.02",
    group: "Alimentação & Mercado",
    name: "Restaurantes & Refeições",
    type: "despesa",
    dreLine: "Alimentação",
    niche: "pessoal",
  },
  {
    id: "pf-401",
    code: "4.01",
    group: "Saúde & Cuidados",
    name: "Farmácia & Medicamentos",
    type: "despesa",
    dreLine: "Saúde",
    niche: "pessoal",
  },
  {
    id: "pf-402",
    code: "4.02",
    group: "Saúde & Cuidados",
    name: "Plano de Saúde & Consultas",
    type: "despesa",
    dreLine: "Saúde",
    niche: "pessoal",
  },
  {
    id: "pf-501",
    code: "5.01",
    group: "Transporte & Veículo",
    name: "Combustível Veículo",
    type: "despesa",
    dreLine: "Transporte",
    niche: "pessoal",
  },
  {
    id: "pf-502",
    code: "5.02",
    group: "Transporte & Veículo",
    name: "Manutenção & IPVA",
    type: "despesa",
    dreLine: "Transporte",
    niche: "pessoal",
  },
  {
    id: "pf-601",
    code: "6.01",
    group: "Educação & Lazer",
    name: "Cursos, Graduação & Livros",
    type: "despesa",
    dreLine: "Educação",
    niche: "pessoal",
  },
  {
    id: "pf-602",
    code: "6.02",
    group: "Educação & Lazer",
    name: "Lazer, Viagens & Entretenimento",
    type: "despesa",
    dreLine: "Lazer",
    niche: "pessoal",
  },

  // AGRONEGÓCIO
  {
    id: "ag-101",
    code: "1.01",
    group: "Receitas Rurais",
    name: "Venda de Soja / Milho",
    type: "receita",
    dreLine: "Receita Bruta",
    niche: "agro",
  },
  {
    id: "ag-102",
    code: "1.02",
    group: "Receitas Rurais",
    name: "Venda de Pecuária / Gado",
    type: "receita",
    dreLine: "Receita Bruta",
    niche: "agro",
  },
  {
    id: "ag-201",
    code: "2.01",
    group: "Insumos & Lavoura",
    name: "Sementes, Fertilizantes & Adubos",
    type: "despesa",
    dreLine: "Custos Agro",
    niche: "agro",
  },
  {
    id: "ag-202",
    code: "2.02",
    group: "Insumos & Lavoura",
    name: "Defensivos Agrícolas",
    type: "despesa",
    dreLine: "Custos Agro",
    niche: "agro",
  },
  {
    id: "ag-203",
    code: "2.03",
    group: "Insumos & Lavoura",
    name: "Combustível para Tratores/Maquinários",
    type: "despesa",
    dreLine: "Custos Agro",
    niche: "agro",
  },
  {
    id: "ag-204",
    code: "2.04",
    group: "Insumos & Lavoura",
    name: "Arrendamento Rural Pago",
    type: "despesa",
    dreLine: "Custos Agro",
    niche: "agro",
  },

  // PRESTAÇÃO DE SERVIÇOS & PME
  {
    id: "sv-101",
    code: "1.01",
    group: "Receitas de Serviços",
    name: "Honorários de BPO / Consultoria",
    type: "receita",
    dreLine: "Receita Bruta",
    niche: "servicos",
  },
  {
    id: "sv-201",
    code: "2.01",
    group: "Despesas Operacionais",
    name: "Softwares, SaaS & Licenças",
    type: "despesa",
    dreLine: "Despesas Administrativas",
    niche: "servicos",
  },
  {
    id: "sv-202",
    code: "2.02",
    group: "Despesas Operacionais",
    name: "Impostos Simples Nacional / DAS",
    type: "despesa",
    dreLine: "Tributos",
    niche: "servicos",
  },
];

export function CategoriasPage() {
  const { client } = useActiveClient();
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<"todos" | "receita" | "despesa">("todos");
  const [modalOpen, setModalOpen] = useState(false);

  // Filtra as categorias de acordo com o nicho do cliente ativo
  const filtered = useMemo(() => {
    return allCategories.filter((c) => {
      // Se o cliente for de finanças pessoais, exibe apenas categorias pessoais
      if (client.segment === "pessoal" && c.niche !== "pessoal" && c.niche !== "geral") return false;
      // Se for agro, exibe agro e geral
      if (client.segment === "agro" && c.niche !== "agro" && c.niche !== "geral") return false;
      // Se for serviços, exibe serviços e geral
      if (client.segment === "servicos" && c.niche !== "servicos" && c.niche !== "geral") return false;

      const matchText =
        c.name.toLowerCase().includes(search.toLowerCase()) || c.group.toLowerCase().includes(search.toLowerCase());
      const matchType = filterType === "todos" || c.type === filterType;
      return matchText && matchType;
    });
  }, [client.segment, search, filterType]);

  const groups = useMemo(() => {
    const map = new Map<string, BpoCategory[]>();
    filtered.forEach((c) => {
      if (!map.has(c.group)) map.set(c.group, []);
      map.get(c.group)!.push(c);
    });
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <AppShell
      title="Plano de Contas Gerencial"
      subtitle={`Categorias personalizadas para o nicho: ${segments[client.segment]?.label} · Cliente: ${client.name}`}
      actions={
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="size-4" /> Nova Categoria
        </Button>
      }
    >
      <div className="space-y-6">
        <div className="panel p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[16rem]">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar categoria..."
              className="pl-10 text-xs"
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
              Todas ({filtered.length})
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
              Despesas
            </Button>
          </div>
        </div>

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
                      <span className="num text-xs font-mono text-muted-foreground w-16">{cat.code}</span>
                      <span className="font-medium text-foreground">{cat.name}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="text-[11px] text-muted-foreground">
                        Linha DRE: {cat.dreLine}
                      </Badge>
                      <Badge
                        className={`text-[10px] ${cat.type === "receita" ? "bg-emerald-500/15 text-emerald-600 border border-emerald-500/30" : "bg-secondary text-muted-foreground"}`}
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
