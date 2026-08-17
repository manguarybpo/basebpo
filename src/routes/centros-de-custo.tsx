import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { ImportExport } from "@/components/ImportExport";
import { parseBool, parseNumber } from "@/lib/csv";
import type { CostCenter } from "@/lib/cadastros";
import { useCadastros } from "@/context/cadastros-context";
import { brl, num } from "@/lib/format";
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

export const Route = createFileRoute("/centros-de-custo")({
  head: () => ({
    meta: [
      { title: "Centros de custo e rateio — AgroBPO Flow" },
      {
        name: "description",
        content:
          "Centros de custo produtivos, indiretos e administrativos com rateio automático por hectare.",
      },
      { property: "og:title", content: "Centros de custo e rateio — AgroBPO Flow" },
      {
        property: "og:description",
        content: "Estrutura de centros de custo com critério de rateio por hectare.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CentrosPage,
});

const kindLabel = { produtivo: "Produtivo", indireto: "Indireto", administrativo: "Administrativo" } as const;

function CentrosPage() {
  const { costCenters, addCostCenters } = useCadastros();
  const [despesa, setDespesa] = useState(74880);

  const produtivos = costCenters.filter((c) => c.kind === "produtivo" && c.active);
  const totalHa = produtivos.reduce((s, c) => s + c.hectares, 0);
  const rateio = useMemo(
    () =>
      produtivos.map((c) => ({
        ...c,
        share: totalHa ? c.hectares / totalHa : 0,
        value: totalHa ? (despesa * c.hectares) / totalHa : 0,
      })),
    [produtivos, totalHa, despesa],
  );

  return (
    <AppShell
      title="Centros de custo"
      subtitle="Estrutura de apropriação e simulação de rateio por hectare"
      actions={
        <div className="flex flex-wrap gap-2">
          <ImportExport
            entity="centros-de-custo"
            headers={["codigo", "nome", "tipo", "hectares", "criterio_rateio", "ativo"]}
            sample={[
              { codigo: "1.05", nome: "Soja 26/27 · Gleba Sul", tipo: "produtivo", hectares: "450", criterio_rateio: "hectare", ativo: "sim" },
              { codigo: "3.02", nome: "Comercial", tipo: "administrativo", hectares: "0", criterio_rateio: "manual", ativo: "sim" },
            ]}
            exportRows={() =>
              costCenters.map((c) => ({
                codigo: c.code,
                nome: c.name,
                tipo: c.kind,
                hectares: c.hectares,
                criterio_rateio: c.criteria,
                ativo: c.active ? "sim" : "nao",
              }))
            }
            onImport={(rows) => {
              const errors: string[] = [];
              const parsed: Array<Omit<CostCenter, "id" | "clientId">> = [];
              rows.forEach((r, i) => {
                const name = (r["nome"] ?? "").trim();
                if (name.length < 2) {
                  errors.push(`Linha ${i + 2}: coluna "nome" obrigatória`);
                  return;
                }
                const kindRaw = (r["tipo"] ?? "produtivo").toLowerCase();
                const critRaw = (r["criterio_rateio"] ?? "hectare").toLowerCase();
                parsed.push({
                  code: (r["codigo"] ?? "").trim() || `9.${String(i + 1).padStart(2, "0")}`,
                  name,
                  kind: (["produtivo", "indireto", "administrativo"].includes(kindRaw) ? kindRaw : "produtivo") as CostCenter["kind"],
                  hectares: parseNumber(r["hectares"] ?? "0"),
                  criteria: (["hectare", "direto", "manual"].includes(critRaw) ? critRaw : "manual") as CostCenter["criteria"],
                  active: parseBool(r["ativo"] ?? "sim"),
                });
              });
              if (parsed.length) addCostCenters(parsed);
              return { imported: parsed.length, errors };
            }}
          />
          <NovoCentro />
        </div>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="panel overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Código</th>
                <th className="px-4 py-3 font-medium">Centro de custo</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">Tipo</th>
                <th className="px-4 py-3 text-right font-medium">Hectares</th>
                <th className="px-4 py-3 text-right font-medium">Critério</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {costCenters.map((c) => (
                <tr key={c.id} className="transition-colors hover:bg-secondary/40">
                  <td className="num px-4 py-3 text-muted-foreground">{c.code}</td>
                  <td className="px-4 py-3">
                    {c.name}
                    {!c.active ? <span className="ml-2 text-xs text-muted-foreground">inativo</span> : null}
                  </td>
                  <td className="hidden px-4 py-3 text-xs text-muted-foreground md:table-cell">
                    {kindLabel[c.kind]}
                  </td>
                  <td className="num px-4 py-3 text-right">{c.hectares ? num(c.hectares, 0) : "—"}</td>
                  <td className="px-4 py-3 text-right">
                    <Badge variant="outline" className="border-border text-muted-foreground">
                      {c.criteria === "hectare" ? "por hectare" : c.criteria === "direto" ? "direto" : "manual"}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <aside className="panel h-fit p-5">
          <h2 className="text-base font-semibold">Simulador de rateio por hectare</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Base total: <span className="num">{num(totalHa, 0)}</span> ha produtivos
          </p>
          <div className="mt-4 grid gap-2">
            <Label htmlFor="desp">Despesa indireta a ratear</Label>
            <Input
              id="desp"
              inputMode="numeric"
              className="num"
              value={despesa ? despesa.toString() : ""}
              onChange={(e) => setDespesa(Number(e.target.value.replace(/\D/g, "")))}
            />
            <p className="num text-xs text-muted-foreground">{brl(despesa)}</p>
          </div>
          <ul className="mt-4 space-y-2 text-sm">
            {rateio.map((r) => (
              <li key={r.id} className="border-b border-border/60 pb-2">
                <div className="flex justify-between gap-3">
                  <span className="truncate">{r.name}</span>
                  <span className="num font-medium">{brl(r.value)}</span>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                    <div className="h-full bg-primary" style={{ width: `${r.share * 100}%` }} />
                  </div>
                  <span className="num text-xs text-muted-foreground">
                    {num(r.share * 100, 1)}% · {num(r.hectares, 0)} ha
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </AppShell>
  );
}

function NovoCentro() {
  const { addCostCenter } = useCadastros();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"produtivo" | "indireto" | "administrativo">("produtivo");
  const [hectares, setHectares] = useState("");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="size-4" /> Novo centro de custo
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Novo centro de custo</DialogTitle>
          <DialogDescription>Informe a área em hectares para habilitar o rateio automático.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid grid-cols-[1fr_2fr] gap-3">
            <div className="grid gap-2">
              <Label htmlFor="cod">Código</Label>
              <Input id="cod" className="num" maxLength={10} value={code} onChange={(e) => setCode(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="ccname">Nome</Label>
              <Input id="ccname" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
            </div>
          </div>
          <div className="grid gap-2">
            <Label>Tipo</Label>
            <Select value={kind} onValueChange={(v) => setKind(v as typeof kind)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="produtivo">Produtivo</SelectItem>
                <SelectItem value="indireto">Indireto</SelectItem>
                <SelectItem value="administrativo">Administrativo</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="ha">Hectares</Label>
            <Input
              id="ha"
              inputMode="numeric"
              className="num"
              value={hectares}
              onChange={(e) => setHectares(e.target.value.replace(/\D/g, ""))}
            />
          </div>
          <Button
            onClick={() => {
              if (name.trim().length < 2) {
                toast.error("Informe o nome do centro de custo");
                return;
              }
              addCostCenter({
                code: code || "0.00",
                name: name.trim(),
                kind,
                hectares: Number(hectares || 0),
                criteria: kind === "produtivo" ? "hectare" : "manual",
                active: true,
              });
              toast.success("Centro de custo criado");
              setName("");
              setCode("");
              setHectares("");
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