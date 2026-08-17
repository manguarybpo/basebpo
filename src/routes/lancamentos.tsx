import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { FileText, Paperclip, Plus, Repeat, Sprout } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ImportExport } from "@/components/ImportExport";
import { parseNumber } from "@/lib/csv";
import { useActiveClient } from "@/context/client-context";
import { commodities, entries, type Entry } from "@/lib/mock-data";
import { brl, dateBR, maskCurrency, maskDate, num } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { toast } from "sonner";

export const Route = createFileRoute("/lancamentos")({
  head: () => ({
    meta: [
      { title: "Contas a pagar e receber — AgroBPO Flow" },
      {
        name: "description",
        content:
          "Lançamentos financeiros com máscaras brasileiras, recorrência de despesas fixas e provisionamento indexado a commodities.",
      },
      { property: "og:title", content: "Contas a pagar e receber — AgroBPO Flow" },
      {
        property: "og:description",
        content: "Cadastro ágil de títulos, recorrências e contratos em sacas com conversão em R$.",
      },
    ],
  }),
  component: Lancamentos,
});

function Lancamentos() {
  const { client } = useActiveClient();
  const [tab, setTab] = useState<"todos" | "pagar" | "receber">("todos");
  const [imported, setImported] = useState<Entry[]>([]);
  const all = useMemo(() => [...imported, ...entries], [imported]);
  const list = useMemo(
    () => all.filter((e) => e.clientId === client.id && (tab === "todos" || e.type === tab)),
    [all, client.id, tab],
  );
  const [selected, setSelected] = useState<Entry | null>(list[0] ?? null);
  const current = list.find((e) => e.id === selected?.id) ?? list[0] ?? null;

  return (
    <AppShell
      title="Lançamentos"
      subtitle="Contas a pagar e a receber do cliente ativo, com prévia de anexo em split-screen"
      actions={
        <div className="flex flex-wrap gap-2">
          <ImportExport
            entity="lancamentos"
            headers={["tipo", "descricao", "favorecido", "categoria", "centro_de_custo", "vencimento", "valor", "status", "recorrencia"]}
            sample={[
              { tipo: "pagar", descricao: "Diesel S10 — 5.000 L", favorecido: "Posto Trevo", categoria: "Diesel S10", centro_de_custo: "Rateio Indireto", vencimento: "25/09/2026", valor: "31.200,00", status: "aberto", recorrencia: "" },
              { tipo: "pagar", descricao: "Pró-labore sócio 1", favorecido: "João M. Oliveira", categoria: "Pró-labore", centro_de_custo: "Administrativo", vencimento: "05/09/2026", valor: "18.000,00", status: "aberto", recorrencia: "Mensal" },
              { tipo: "receber", descricao: "Venda de grãos lote 12", favorecido: "Cargill Agrícola", categoria: "Venda de grãos", centro_de_custo: "Soja 25/26", vencimento: "30/09/2026", valor: "420.000,00", status: "aberto", recorrencia: "" },
            ]}
            exportRows={() =>
              all
                .filter((e) => e.clientId === client.id)
                .map((e) => ({
                  tipo: e.type,
                  descricao: e.description,
                  favorecido: e.counterparty,
                  categoria: e.category,
                  centro_de_custo: e.costCenter,
                  vencimento: dateBR(e.due),
                  valor: e.amount.toFixed(2).replace(".", ","),
                  status: e.status,
                  recorrencia: e.recurring ?? "",
                }))
            }
            onImport={(rows) => {
              const errors: string[] = [];
              const parsed: Entry[] = [];
              rows.forEach((r, i) => {
                const description = (r["descricao"] ?? "").trim();
                const amount = parseNumber(r["valor"] ?? "");
                if (!description) {
                  errors.push(`Linha ${i + 2}: coluna "descricao" obrigatória`);
                  return;
                }
                if (amount <= 0) {
                  errors.push(`Linha ${i + 2}: valor inválido`);
                  return;
                }
                const raw = (r["vencimento"] ?? "").trim();
                const due = /^\d{2}\/\d{2}\/\d{4}$/.test(raw)
                  ? `${raw.slice(6, 10)}-${raw.slice(3, 5)}-${raw.slice(0, 2)}`
                  : raw;
                const statusRaw = (r["status"] ?? "aberto").toLowerCase();
                parsed.push({
                  id: `imp-${Date.now()}-${i}`,
                  clientId: client.id,
                  type: (r["tipo"] ?? "pagar").toLowerCase() === "receber" ? "receber" : "pagar",
                  description,
                  counterparty: (r["favorecido"] ?? "").trim(),
                  category: (r["categoria"] ?? "").trim(),
                  costCenter: (r["centro_de_custo"] ?? "").trim(),
                  due,
                  amount,
                  status: (["aberto", "pago", "atrasado"].includes(statusRaw) ? statusRaw : "aberto") as Entry["status"],
                  ...((r["recorrencia"] ?? "").trim() ? { recurring: (r["recorrencia"] ?? "").trim() } : {}),
                });
              });
              if (parsed.length) setImported((prev) => [...parsed, ...prev]);
              return { imported: parsed.length, errors };
            }}
          />
          <NovoLancamento />
        </div>
      }
    >
      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)} className="mb-4">
        <TabsList>
          <TabsTrigger value="todos">Todos</TabsTrigger>
          <TabsTrigger value="pagar">A pagar</TabsTrigger>
          <TabsTrigger value="receber">A receber</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="panel overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Vencimento</th>
                <th className="px-4 py-3 font-medium">Descrição</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">Centro de custo</th>
                <th className="px-4 py-3 text-right font-medium">Valor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {list.map((e) => (
                <tr
                  key={e.id}
                  onClick={() => setSelected(e)}
                  className={`cursor-pointer transition-colors hover:bg-secondary/50 ${current?.id === e.id ? "bg-secondary/50" : ""}`}
                >
                  <td className="num px-4 py-3 whitespace-nowrap">
                    {dateBR(e.due)}
                    {e.status === "atrasado" ? (
                      <span className="ml-2 text-xs text-destructive">atrasado</span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span>{e.description}</span>
                      {e.recurring ? <Repeat className="size-3.5 text-info" /> : null}
                      {e.indexed ? <Sprout className="size-3.5 text-primary" /> : null}
                      {e.attachment ? <Paperclip className="size-3.5 text-muted-foreground" /> : null}
                    </div>
                    <p className="text-xs text-muted-foreground">{e.counterparty}</p>
                  </td>
                  <td className="hidden px-4 py-3 text-xs text-muted-foreground md:table-cell">
                    {e.costCenter}
                  </td>
                  <td
                    className={`num px-4 py-3 text-right whitespace-nowrap ${e.type === "receber" ? "text-success" : ""}`}
                  >
                    {e.type === "receber" ? "" : "-"}
                    {brl(e.amount)}
                  </td>
                </tr>
              ))}
              {!list.length ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-muted-foreground">
                    Nenhum lançamento para este filtro.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <aside className="panel sticky top-28 h-fit p-5">
          {current ? (
            <>
              <Badge variant="outline" className="mb-3 border-primary/40 text-primary">
                {current.type === "receber" ? "A receber" : "A pagar"}
              </Badge>
              <h2 className="text-lg font-semibold">{current.description}</h2>
              <p className="text-sm text-muted-foreground">{current.counterparty}</p>

              <dl className="mt-4 space-y-2 text-sm">
                <Row label="Valor" value={brl(current.amount)} />
                <Row label="Vencimento" value={dateBR(current.due)} />
                <Row label="Categoria" value={current.category} />
                <Row label="Centro de custo" value={current.costCenter} />
                {current.recurring ? <Row label="Recorrência" value={current.recurring} /> : null}
              </dl>

              {current.indexed ? (
                <div className="mt-4 rounded-md border border-primary/30 bg-primary/5 p-3 text-sm">
                  <p className="mb-1 flex items-center gap-2 font-medium text-primary">
                    <Sprout className="size-4" /> Indexado a commodity
                  </p>
                  <p className="num text-xs text-muted-foreground">
                    {num(current.indexed.qty, 0)}{" "}
                    {commodities.find((c) => c.id === current.indexed!.commodity)?.unit}(s) ×{" "}
                    {brl(commodities.find((c) => c.id === current.indexed!.commodity)?.price ?? 0)} ={" "}
                    <strong className="text-foreground">{brl(current.amount)}</strong>
                  </p>
                </div>
              ) : null}

              <div className="mt-4">
                <p className="mb-2 text-xs tracking-wide text-muted-foreground uppercase">
                  Prévia do anexo
                </p>
                <div className="flex h-56 flex-col items-center justify-center rounded-md border border-dashed border-border bg-surface-2 text-center">
                  <FileText className="size-8 text-muted-foreground" />
                  <p className="mt-2 text-xs text-muted-foreground">
                    {current.attachment ?? "Nenhum documento anexado"}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex gap-2">
                <Button className="flex-1" onClick={() => toast.success("Título marcado como pago")}>
                  Baixar título
                </Button>
                <Button variant="outline" onClick={() => toast("Edição aberta")}>
                  Editar
                </Button>
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Selecione um lançamento.</p>
          )}
        </aside>
      </div>
    </AppShell>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-border/60 pb-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="num text-right">{value}</dd>
    </div>
  );
}

function NovoLancamento() {
  const [valor, setValor] = useState("");
  const [data, setData] = useState("");
  const [indexado, setIndexado] = useState(false);
  const [qtd, setQtd] = useState("");
  const [commodity, setCommodity] = useState("soja");
  const cot = commodities.find((c) => c.id === commodity)!;
  const convertido = Number(qtd.replace(/\D/g, "")) * cot.price;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button>
          <Plus className="size-4" /> Novo lançamento
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Novo lançamento</DialogTitle>
          <DialogDescription>
            Máscaras no padrão brasileiro e cadastro de favorecido on-the-fly.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="desc">Descrição</Label>
            <Input id="desc" placeholder="Ex.: Arrendamento Gleba Norte" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="fav">Favorecido / fornecedor</Label>
            <Input id="fav" placeholder="Digite para buscar ou criar novo…" />
            <p className="text-xs text-muted-foreground">
              Não encontrou? O favorecido é criado automaticamente ao salvar.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="valor">Valor</Label>
              <Input
                id="valor"
                inputMode="numeric"
                className="num"
                value={valor ? `R$ ${valor}` : ""}
                onChange={(ev) => setValor(maskCurrency(ev.target.value))}
                placeholder="R$ 0,00"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="data">Vencimento</Label>
              <Input
                id="data"
                inputMode="numeric"
                className="num"
                value={data}
                onChange={(ev) => setData(maskDate(ev.target.value))}
                placeholder="DD/MM/AAAA"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={indexado}
              onChange={(ev) => setIndexado(ev.target.checked)}
              className="size-4 accent-current text-primary"
            />
            Provisionar indexado a commodity
          </label>

          {indexado ? (
            <div className="grid grid-cols-2 gap-3 rounded-md border border-primary/30 bg-primary/5 p-3">
              <div className="grid gap-2">
                <Label>Commodity</Label>
                <Select value={commodity} onValueChange={setCommodity}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {commodities.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name} ({c.unit})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="qtd">Quantidade</Label>
                <Input
                  id="qtd"
                  inputMode="numeric"
                  className="num"
                  value={qtd}
                  onChange={(ev) => setQtd(ev.target.value.replace(/\D/g, ""))}
                  placeholder="3.000"
                />
              </div>
              <p className="num col-span-2 text-xs text-muted-foreground">
                Cotação do dia {brl(cot.price)} → equivalente{" "}
                <strong className="text-foreground">{brl(convertido)}</strong>
              </p>
            </div>
          ) : null}

          <Button onClick={() => toast.success("Lançamento salvo (demonstração)")}>Salvar</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}