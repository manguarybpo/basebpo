import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { useCadastros } from "@/context/cadastros-context";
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
      { title: "Plano de categorias — AgroBPO Flow" },
      {
        name: "description",
        content:
          "Plano de contas gerencial do agro: categorias de receita e despesa vinculadas às linhas do DRE.",
      },
      { property: "og:title", content: "Plano de categorias — AgroBPO Flow" },
      {
        property: "og:description",
        content: "Categorias de receita e despesa amarradas ao DRE gerencial.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CategoriasPage,
});

function CategoriasPage() {
  const { categories } = useCadastros();

  return (
    <AppShell
      title="Categorias"
      subtitle="Plano de contas gerencial vinculado às linhas do DRE"
      actions={<NovaCategoria />}
    >
      <div className="panel overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b border-border text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Categoria</th>
              <th className="px-4 py-3 font-medium">Tipo</th>
              <th className="hidden px-4 py-3 font-medium md:table-cell">Grupo</th>
              <th className="hidden px-4 py-3 font-medium lg:table-cell">Linha do DRE</th>
              <th className="px-4 py-3 text-right font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {categories.map((c) => (
              <tr key={c.id} className="transition-colors hover:bg-secondary/40">
                <td className="px-4 py-3">{c.name}</td>
                <td className="px-4 py-3">
                  <span className={c.type === "receita" ? "text-success" : "text-muted-foreground"}>
                    {c.type === "receita" ? "Receita" : "Despesa"}
                  </span>
                </td>
                <td className="hidden px-4 py-3 text-xs text-muted-foreground md:table-cell">{c.group}</td>
                <td className="hidden px-4 py-3 text-xs text-muted-foreground lg:table-cell">{c.dreLine}</td>
                <td className="px-4 py-3 text-right">
                  <Badge variant={c.active ? "outline" : "secondary"} className={c.active ? "border-primary/40 text-primary" : ""}>
                    {c.active ? "Ativa" : "Inativa"}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}

function NovaCategoria() {
  const { addCategory } = useCadastros();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<"receita" | "despesa">("despesa");
  const [group, setGroup] = useState("Custo direto");
  const [dreLine, setDreLine] = useState("Custos diretos de produção");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="size-4" /> Nova categoria
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Nova categoria</DialogTitle>
          <DialogDescription>Vincule a categoria a um grupo e a uma linha do DRE.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="cat">Nome</Label>
            <Input id="cat" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label>Tipo</Label>
            <Select value={type} onValueChange={(v) => setType(v as typeof type)}>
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
            <Label htmlFor="grupo">Grupo</Label>
            <Input id="grupo" maxLength={60} value={group} onChange={(e) => setGroup(e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="dre">Linha do DRE</Label>
            <Input id="dre" maxLength={60} value={dreLine} onChange={(e) => setDreLine(e.target.value)} />
          </div>
          <Button
            onClick={() => {
              if (name.trim().length < 2) {
                toast.error("Informe o nome da categoria");
                return;
              }
              addCategory({ name: name.trim(), type, group, dreLine, active: true });
              toast.success("Categoria criada");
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