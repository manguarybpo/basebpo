import { useState, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { FolderTree, Plus, Search } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useActiveClient } from "@/context/client-context";
import { useCadastros } from "@/context/cadastros-context";
import { segments } from "@/lib/segments";
import type { Category } from "@/lib/cadastros";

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

export function CategoriasPage() {
  const { client } = useActiveClient();
  const { categories, addCategory } = useCadastros();
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<"todos" | "receita" | "despesa">("todos");
  const [modalOpen, setModalOpen] = useState(false);

  // Form state - Nova Categoria
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [group, setGroup] = useState("");
  const [type, setType] = useState<Category["type"]>("despesa");
  const [dreLine, setDreLine] = useState("");

  const filtered = useMemo(() => {
    return categories.filter((c) => {
      const matchText =
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.group.toLowerCase().includes(search.toLowerCase());
      const matchType = filterType === "todos" || c.type === filterType;
      return matchText && matchType;
    });
  }, [categories, search, filterType]);

  const groups = useMemo(() => {
    const map = new Map<string, Category[]>();
    filtered.forEach((c) => {
      if (!map.has(c.group)) map.set(c.group, []);
      map.get(c.group)!.push(c);
    });
    return Array.from(map.entries());
  }, [filtered]);

  const handleCreateCategory = () => {
    if (name.trim().length < 2) {
      toast.error("Informe o nome da categoria.");
      return;
    }
    if (group.trim().length < 2) {
      toast.error("Informe o grupo da categoria.");
      return;
    }
    addCategory({
      code: code.trim() || "9.00",
      name: name.trim(),
      type,
      group: group.trim(),
      parent: group.trim(),
      dreLine: dreLine.trim() || group.trim(),
      active: true,
    });
    toast.success("Categoria criada com sucesso!");
    setCode("");
    setName("");
    setGroup("");
    setDreLine("");
    setType("despesa");
    setModalOpen(false);
  };

  return (
    <AppShell
      title="Plano de Contas Gerencial"
      subtitle={`Categorias personalizadas para o nicho: ${segments[client.segment]?.label} · Cliente: ${client.name}`}
      actions={
        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="size-4" /> Nova Categoria
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Nova Categoria</DialogTitle>
              <DialogDescription>
                Adicione uma categoria ao plano de contas de {client.name}.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4">
              <div className="grid grid-cols-[1fr_2fr] gap-3">
                <div className="grid gap-2">
                  <Label htmlFor="cat-code">Código</Label>
                  <Input
                    id="cat-code"
                    className="num"
                    maxLength={10}
                    placeholder="9.00"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="cat-name">Nome</Label>
                  <Input
                    id="cat-name"
                    maxLength={80}
                    placeholder="Ex: Consultoria Especializada"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="cat-group">Grupo</Label>
                <Input
                  id="cat-group"
                  maxLength={80}
                  placeholder="Ex: Despesas Operacionais"
                  value={group}
                  onChange={(e) => setGroup(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-2">
                  <Label>Tipo</Label>
                  <Select value={type} onValueChange={(v) => setType(v as Category["type"])}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="receita">Receita</SelectItem>
                      <SelectItem value="despesa">Despesa</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="cat-dre">Linha DRE</Label>
                  <Input
                    id="cat-dre"
                    maxLength={80}
                    placeholder="Ex: Despesas Administrativas"
                    value={dreLine}
                    onChange={(e) => setDreLine(e.target.value)}
                  />
                </div>
              </div>
              <Button onClick={handleCreateCategory}>Salvar</Button>
            </div>
          </DialogContent>
        </Dialog>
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
                      <span className="num text-xs font-mono text-muted-foreground w-16">
                        {cat.code}
                      </span>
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

          {groups.length === 0 && (
            <div className="panel p-12 text-center text-xs text-muted-foreground">
              Nenhuma categoria encontrada para {client.name}.
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
