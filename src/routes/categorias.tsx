import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { ImportExport } from "@/components/ImportExport";
import { useCadastros } from "@/context/cadastros-context";
import { bpoChart, type Category } from "@/lib/cadastros";
import { parseBool } from "@/lib/csv";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/categorias")({
  head: () => ({
    meta: [
      { title: "Plano de categorias e subcategorias — AgroBPO Flow" },
      {
        name: "description",
        content:
          "Plano de contas do BPO financeiro com categorias e subcategorias (combustível, pró-labore, salários) e importação por planilha.",
      },
      { property: "og:title", content: "Plano de categorias e subcategorias — AgroBPO Flow" },
      {
        property: "og:description",
        content: "Categorias e subcategorias do BPO financeiro com importação e exportação em CSV.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CategoriasPage,
});

const CSV_HEADERS = ["codigo", "categoria", "subcategoria", "tipo", "linha_dre", "ativa"];

function CategoriasPage() {
  const { categories, addCategories } = useCadastros();
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"todos" | "receita" | "despesa">("todos");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return categories.filter(
      (c) =>
        (typeFilter === "todos" || c.type === typeFilter) &&
        (!q || c.name.toLowerCase().includes(q) || c.group.toLowerCase().includes(q) || c.code.includes(q)),
    );
  }, [categories, query, typeFilter]);

  const groups = useMemo(() => {
    const map = new Map<string, { parent: Category | undefined; children: Category[] }>();
    for (const c of [...filtered].sort((a, b) => a.code.localeCompare(b.code, "pt-BR", { numeric: true }))) {
      const entry = map.get(c.group) ?? { parent: undefined, children: [] };
      if (c.parent === "") entry.parent = c;
      else entry.children.push(c);
      map.set(c.group, entry);
    }
    return [...map.entries()];
  }, [filtered]);

  const rowsForExport = () =>
    categories.map((c) => ({
      codigo: c.code,
      categoria: c.group,
      subcategoria: c.parent === "" ? "" : c.name,
      tipo: c.type,
      linha_dre: c.dreLine,
      ativa: c.active ? "sim" : "nao",
    }));

  return (
    <AppShell
      title="Categorias e subcategorias"
      subtitle="Plano de contas do BPO financeiro vinculado às linhas do DRE"
      actions={
        <div className="flex flex-wrap gap-2">
          <ImportExport
            entity="categorias"
            headers={CSV_HEADERS}
            sample={[
              { codigo: "3.03.009", categoria: "Combustíveis e lubrificantes", subcategoria: "Diesel aditivado", tipo: "despesa", linha_dre: "Custos diretos de produção", ativa: "sim" },
              { codigo: "4.01.012", categoria: "Pessoal e encargos", subcategoria: "Pró-labore sócio 2", tipo: "despesa", linha_dre: "Despesas com pessoal", ativa: "sim" },
              { codigo: "1.01.009", categoria: "Receita operacional", subcategoria: "Venda de sementes", tipo: "receita", linha_dre: "Receita bruta", ativa: "sim" },
            ]}
            exportRows={rowsForExport}
            onImport={(rows) => {
              const errors: string[] = [];
              const parsed: Array<Omit<Category, "id" | "clientId">> = [];
              rows.forEach((r, i) => {
                const group = (r["categoria"] ?? "").trim();
                const sub = (r["subcategoria"] ?? "").trim();
                const name = sub || group;
                if (!group) {
                  errors.push(`Linha ${i + 2}: coluna "categoria" obrigatória`);
                  return;
                }
                const type = (r["tipo"] ?? "despesa").toLowerCase() === "receita" ? "receita" : "despesa";
                parsed.push({
                  code: (r["codigo"] ?? "").trim() || `9.99.${String(i + 1).padStart(3, "0")}`,
                  name,
                  type,
                  group,
                  parent: sub ? group : "",
                  dreLine: (r["linha_dre"] ?? "").trim() || (type === "receita" ? "Receita bruta" : "Despesas administrativas"),
                  active: parseBool(r["ativa"] ?? "sim"),
                });
              });
              if (parsed.length) addCategories(parsed);
              return { imported: parsed.length, errors };
            }}
          />
          <NovaCategoria />
        </div>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Buscar por categoria, subcategoria ou código"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as typeof typeFilter)}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os tipos</SelectItem>
            <SelectItem value="receita">Receitas</SelectItem>
            <SelectItem value="despesa">Despesas</SelectItem>
          </SelectContent>
        </Select>
        <Badge variant="outline" className="border-primary/40 text-primary">
          {categories.length} contas
        </Badge>
      </div>

      <div className="grid gap-3">
        {groups.map(([groupName, entry]) => (
          <section key={groupName} className="panel overflow-hidden">
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
              <div>
                <p className="text-sm font-semibold">
                  <span className="mr-2 text-xs text-muted-foreground">{entry.parent?.code ?? ""}</span>
                  {groupName}
                </p>
                <p className="text-xs text-muted-foreground">{entry.parent?.dreLine}</p>
              </div>
              <Badge
                variant="outline"
                className={entry.parent?.type === "receita" ? "border-success/40 text-success" : ""}
              >
                {entry.parent?.type === "receita" ? "Receita" : "Despesa"} · {entry.children.length} subcategorias
              </Badge>
            </header>
            <ul className="divide-y divide-border">
              {entry.children.map((c) => (
                <li
                  key={c.id}
                  className="flex items-center justify-between gap-3 px-4 py-2 text-sm transition-colors hover:bg-secondary/40"
                >
                  <span className="flex items-center gap-3">
                    <span className="w-20 shrink-0 text-xs text-muted-foreground">{c.code}</span>
                    {c.name}
                  </span>
                  <Badge variant={c.active ? "outline" : "secondary"} className="shrink-0">
                    {c.active ? "Ativa" : "Inativa"}
                  </Badge>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </AppShell>
  );
}

function NovaCategoria() {
  const { addCategory, categories } = useCadastros();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [groupName, setGroupName] = useState(bpoChart[0]!.group);

  const groupOptions = useMemo(() => {
    const set = new Set<string>(bpoChart.map((g) => g.group));
    categories.forEach((c) => set.add(c.group));
    return [...set];
  }, [categories]);

  const parentRow = categories.find((c) => c.group === groupName && c.parent === "");
  const nextCode = () => {
    const base = parentRow?.code ?? "9.99";
    const count = categories.filter((c) => c.group === groupName && c.parent !== "").length + 1;
    return `${base}.${String(count).padStart(3, "0")}`;
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="size-4" /> Nova subcategoria
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Nova subcategoria</DialogTitle>
          <DialogDescription>
            Escolha a categoria pai — o código e a linha do DRE são herdados automaticamente.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label>Categoria pai</Label>
            <Select value={groupName} onValueChange={setGroupName}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                {groupOptions.map((g) => (
                  <SelectItem key={g} value={g}>
                    {g}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="cat">Nome da subcategoria</Label>
            <Input id="cat" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Diesel S10" />
          </div>
          <p className="text-xs text-muted-foreground">
            Código: <span className="font-medium text-foreground">{nextCode()}</span> · DRE:{" "}
            {parentRow?.dreLine ?? "Despesas administrativas"}
          </p>
          <Button
            onClick={() => {
              if (name.trim().length < 2) {
                toast.error("Informe o nome da subcategoria");
                return;
              }
              addCategory({
                code: nextCode(),
                name: name.trim(),
                type: parentRow?.type ?? "despesa",
                group: groupName,
                parent: groupName,
                dreLine: parentRow?.dreLine ?? "Despesas administrativas",
                active: true,
              });
              toast.success("Subcategoria criada");
              setName("");
              setOpen(false);
            }}
          >
            Salvar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
