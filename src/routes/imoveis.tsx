import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Building2, Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ClientScopeNote } from "@/components/ClientScopeNote";
import { usePatrimonio } from "@/context/patrimonio-context";
import {
  expenseCategories,
  frequencyLabel,
  monthlyCost,
  propertyKindLabel,
  propertyUsageLabel,
  type Property,
  type RecurringExpense,
} from "@/lib/patrimonio";
import { brl } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";

export const Route = createFileRoute("/imoveis")({
  head: () => ({
    meta: [
      { title: "Gestão de imóveis — BPO Flow" },
      { name: "description", content: "Cadastro de imóveis do cliente com despesas recorrentes anexadas: aluguel, IPTU, condomínio, energia, seguro e manutenção." },
      { property: "og:title", content: "Gestão de imóveis — BPO Flow" },
      { property: "og:description", content: "Controle imóveis próprios e locados e as despesas fixas de cada um." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ImoveisPage,
});

function ImoveisPage() {
  const { properties, expenses, addProperty, addExpense, toggleExpense, removeExpense } = usePatrimonio();
  const [selected, setSelected] = useState<string | null>(null);
  const current = properties.find((p) => p.id === selected) ?? properties[0];
  const currentExpenses = expenses.filter((e) => e.propertyId === current?.id);
  const totalMensal = expenses.filter((e) => e.active).reduce((s, e) => s + monthlyCost(e), 0);
  const patrimonio = properties.reduce((s, p) => s + (p.marketValue || p.acquisitionValue), 0);

  return (
    <AppShell
      title="Gestão de imóveis"
      subtitle="Imóveis do cliente e despesas recorrentes vinculadas"
      actions={<NewPropertyDialog onCreate={addProperty} />}
    >
      <ClientScopeNote />

      <section className="mb-4 grid gap-4 sm:grid-cols-3">
        <Card label="Imóveis cadastrados" value={String(properties.length)} tone="text-primary" />
        <Card label="Despesa recorrente / mês" value={brl(totalMensal)} tone="text-destructive" />
        <Card label="Valor de mercado" value={brl(patrimonio)} tone="text-success" />
      </section>

      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <div className="space-y-3">
          {properties.map((p) => {
            const cost = expenses
              .filter((e) => e.propertyId === p.id && e.active)
              .reduce((s, e) => s + monthlyCost(e), 0);
            const active = p.id === current?.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelected(p.id)}
                className={`panel w-full p-4 text-left transition ${active ? "ring-2 ring-primary/50" : "hover:bg-muted/40"}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{p.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {p.city}/{p.uf} · {p.area.toLocaleString("pt-BR")} {p.areaUnit === "ha" ? "ha" : "m²"}
                    </p>
                  </div>
                  <Building2 className="size-4 shrink-0 text-muted-foreground" />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className="text-[11px]">{propertyKindLabel[p.kind]}</Badge>
                  <Badge variant="outline" className="text-[11px]">{propertyUsageLabel[p.usage]}</Badge>
                </div>
                <p className="num mt-2 text-xs text-muted-foreground">{brl(cost)} / mês</p>
              </button>
            );
          })}
        </div>

        <div className="panel p-4">
          {current ? (
            <>
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">{current.name}</h2>
                  <p className="text-sm text-muted-foreground">
                    {current.address} — {current.city}/{current.uf} · Matrícula {current.registration}
                  </p>
                </div>
                <NewExpenseDialog propertyId={current.id} onCreate={addExpense} />
              </div>

              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Despesa</TableHead>
                      <TableHead>Categoria</TableHead>
                      <TableHead>Fornecedor</TableHead>
                      <TableHead>Recorrência</TableHead>
                      <TableHead className="text-right">Valor</TableHead>
                      <TableHead className="text-right">Custo/mês</TableHead>
                      <TableHead className="text-center">Ativa</TableHead>
                      <TableHead />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {currentExpenses.map((e) => (
                      <TableRow key={e.id} className={e.active ? "" : "opacity-50"}>
                        <TableCell className="font-medium">{e.label}</TableCell>
                        <TableCell className="text-xs">{e.category}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">{e.supplier}</TableCell>
                        <TableCell className="text-xs">
                          {frequencyLabel[e.frequency]} · dia {e.dueDay}
                        </TableCell>
                        <TableCell className="num text-right">{brl(e.amount)}</TableCell>
                        <TableCell className="num text-right text-muted-foreground">{brl(monthlyCost(e))}</TableCell>
                        <TableCell className="text-center">
                          <Switch checked={e.active} onCheckedChange={() => toggleExpense(e.id)} />
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              removeExpense(e.id);
                              toast.success("Despesa removida do imóvel");
                            }}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {currentExpenses.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="py-8 text-center text-sm text-muted-foreground">
                          Nenhuma despesa recorrente anexada a este imóvel.
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </TableBody>
                </Table>
              </div>
            </>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Cadastre o primeiro imóvel do cliente.
            </p>
          )}
        </div>
      </div>
    </AppShell>
  );
}

function Card({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="panel p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`num mt-1 text-xl font-semibold ${tone}`}>{value}</p>
    </div>
  );
}

function NewPropertyDialog({ onCreate }: { onCreate: (p: Omit<Property, "id" | "clientId">) => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    kind: "urbano" as Property["kind"],
    usage: "proprio" as Property["usage"],
    address: "",
    city: "",
    uf: "",
    area: "",
    areaUnit: "m2" as Property["areaUnit"],
    registration: "",
    acquisitionValue: "",
    marketValue: "",
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1">
          <Plus className="size-4" /> Novo imóvel
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Cadastrar imóvel</DialogTitle>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nome / identificação" className="sm:col-span-2">
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Tipo">
            <Select value={form.kind} onValueChange={(v) => setForm({ ...form, kind: v as Property["kind"] })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(propertyKindLabel).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Situação">
            <Select value={form.usage} onValueChange={(v) => setForm({ ...form, usage: v as Property["usage"] })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(propertyUsageLabel).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Endereço" className="sm:col-span-2">
            <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </Field>
          <Field label="Cidade">
            <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </Field>
          <Field label="UF">
            <Input maxLength={2} value={form.uf} onChange={(e) => setForm({ ...form, uf: e.target.value.toUpperCase() })} />
          </Field>
          <Field label="Área">
            <Input inputMode="decimal" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} />
          </Field>
          <Field label="Unidade">
            <Select value={form.areaUnit} onValueChange={(v) => setForm({ ...form, areaUnit: v as Property["areaUnit"] })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="m2">m²</SelectItem>
                <SelectItem value="ha">hectares</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Matrícula">
            <Input value={form.registration} onChange={(e) => setForm({ ...form, registration: e.target.value })} />
          </Field>
          <Field label="Valor de aquisição (R$)">
            <Input inputMode="decimal" value={form.acquisitionValue} onChange={(e) => setForm({ ...form, acquisitionValue: e.target.value })} />
          </Field>
          <Field label="Valor de mercado (R$)">
            <Input inputMode="decimal" value={form.marketValue} onChange={(e) => setForm({ ...form, marketValue: e.target.value })} />
          </Field>
        </div>
        <DialogFooter>
          <Button
            onClick={() => {
              if (!form.name.trim()) {
                toast.error("Informe o nome do imóvel");
                return;
              }
              onCreate({
                name: form.name.trim(),
                kind: form.kind,
                usage: form.usage,
                address: form.address,
                city: form.city,
                uf: form.uf,
                area: toNumber(form.area),
                areaUnit: form.areaUnit,
                registration: form.registration,
                acquisitionValue: toNumber(form.acquisitionValue),
                marketValue: toNumber(form.marketValue),
              });
              toast.success("Imóvel cadastrado");
              setOpen(false);
            }}
          >
            Salvar imóvel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function NewExpenseDialog({
  propertyId,
  onCreate,
}: {
  propertyId: string;
  onCreate: (e: Omit<RecurringExpense, "id">) => void;
}) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    label: "",
    category: expenseCategories[0] as string,
    amount: "",
    dueDay: "10",
    frequency: "mensal" as RecurringExpense["frequency"],
    supplier: "",
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="gap-1">
          <Plus className="size-4" /> Anexar despesa recorrente
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Despesa recorrente do imóvel</DialogTitle>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Descrição" className="sm:col-span-2">
            <Input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} />
          </Field>
          <Field label="Categoria" className="sm:col-span-2">
            <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {expenseCategories.map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Valor (R$)">
            <Input inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          </Field>
          <Field label="Dia de vencimento">
            <Input inputMode="numeric" value={form.dueDay} onChange={(e) => setForm({ ...form, dueDay: e.target.value })} />
          </Field>
          <Field label="Recorrência">
            <Select
              value={form.frequency}
              onValueChange={(v) => setForm({ ...form, frequency: v as RecurringExpense["frequency"] })}
            >
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(frequencyLabel).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Fornecedor">
            <Input value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} />
          </Field>
        </div>
        <DialogFooter>
          <Button
            onClick={() => {
              if (!form.label.trim()) {
                toast.error("Informe a descrição da despesa");
                return;
              }
              onCreate({
                propertyId,
                label: form.label.trim(),
                category: form.category,
                amount: toNumber(form.amount),
                dueDay: Math.min(Math.max(Number(form.dueDay) || 1, 1), 31),
                frequency: form.frequency,
                supplier: form.supplier,
                active: true,
              });
              toast.success("Despesa anexada ao imóvel");
              setOpen(false);
            }}
          >
            Anexar despesa
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={`space-y-1.5 ${className ?? ""}`}>
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function toNumber(v: string) {
  return Number(v.replace(/\./g, "").replace(",", ".")) || 0;
}
