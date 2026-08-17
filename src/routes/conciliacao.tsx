import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowLeftRight, Check, ClipboardPaste, Upload, Wand2, Zap } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useActiveClient } from "@/context/client-context";
import { bankLines, entries } from "@/lib/mock-data";
import { brl, dateBR } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

export const Route = createFileRoute("/conciliacao")({
  head: () => ({
    meta: [
      { title: "Conciliação bancária inteligente — AgroBPO Flow" },
      {
        name: "description",
        content:
          "Importe OFX, CSV ou cole o extrato e concilie em um clique com sugestões automáticas e motor de regras.",
      },
      { property: "og:title", content: "Conciliação bancária inteligente — AgroBPO Flow" },
      {
        property: "og:description",
        content: "Painel de 2 colunas com match sugerido, detecção de Pix próprio e regras memorizadas.",
      },
    ],
  }),
  component: Conciliacao,
});

const filters = ["Todos", "Entradas", "Saídas", "Sem sugestão"] as const;

function Conciliacao() {
  const { client } = useActiveClient();
  const [filter, setFilter] = useState<(typeof filters)[number]>("Todos");
  const [done, setDone] = useState<string[]>([]);
  const lines = useMemo(
    () =>
      bankLines
        .filter((b) => b.clientId === client.id && !done.includes(b.id))
        .filter((b) =>
          filter === "Entradas"
            ? b.amount > 0
            : filter === "Saídas"
              ? b.amount < 0
              : filter === "Sem sugestão"
                ? !b.suggestion
                : true,
        ),
    [client.id, filter, done],
  );
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = lines.find((l) => l.id === activeId) ?? lines[0] ?? null;

  const conciliar = (id: string, msg: string) => {
    setDone((d) => [...d, id]);
    toast.success(msg);
  };

  return (
    <AppShell
      title="Conciliação bancária"
      subtitle={`${lines.length} movimentos pendentes · ${client.name}`}
      actions={<Importador />}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="panel overflow-hidden">
          <header className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
            <h2 className="mr-auto text-sm font-semibold">Extrato bancário</h2>
            {filters.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`rounded-full px-3 py-1 text-xs transition-colors ${filter === f ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"}`}
              >
                {f}
              </button>
            ))}
          </header>
          <ul className="divide-y divide-border">
            {lines.map((l) => (
              <li key={l.id}>
                <button
                  type="button"
                  onClick={() => setActiveId(l.id)}
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-secondary/50 ${active?.id === l.id ? "bg-secondary/60" : ""}`}
                >
                  <span className="num w-12 pt-0.5 text-xs text-muted-foreground">
                    {dateBR(l.date).slice(0, 5)}
                  </span>
                  <span className="flex-1">
                    <span className="block text-sm">{l.description}</span>
                    <span className="block text-xs text-muted-foreground">{l.account}</span>
                  </span>
                  <span className={`num text-sm ${l.amount > 0 ? "text-success" : ""}`}>
                    {brl(l.amount)}
                  </span>
                </button>
              </li>
            ))}
            {!lines.length ? (
              <li className="px-4 py-12 text-center text-sm text-muted-foreground">
                Tudo conciliado por aqui. 🎉
              </li>
            ) : null}
          </ul>
        </div>

        <div className="panel sticky top-28 h-fit p-5">
          {active ? (
            <>
              <p className="text-xs tracking-wide text-muted-foreground uppercase">
                Movimento selecionado
              </p>
              <h2 className="mt-1 text-base font-semibold">{active.description}</h2>
              <p className="num mt-1 text-2xl font-bold">{brl(active.amount)}</p>
              <p className="text-xs text-muted-foreground">
                {dateBR(active.date)} · {active.account}
              </p>

              {active.kind === "transfer" ? (
                <div className="mt-4 rounded-md border border-info/40 bg-info/10 p-3">
                  <p className="flex items-center gap-2 text-sm font-medium text-info">
                    <ArrowLeftRight className="size-4" /> Transferência entre contas do cliente
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Pix próprio identificado: Sicredi 4412-3 → Conta corrente 9981. Não impacta o
                    resultado.
                  </p>
                  <Button
                    className="mt-3 w-full"
                    onClick={() => conciliar(active.id, "Transferência conciliada")}
                  >
                    <Check className="size-4" /> Conciliar como transferência
                  </Button>
                </div>
              ) : null}

              {active.suggestion ? (
                <div className="mt-4 rounded-md border border-primary/40 bg-primary/5 p-3">
                  <p className="flex items-center gap-2 text-sm font-medium text-primary">
                    <Wand2 className="size-4" /> Correspondência sugerida
                  </p>
                  <p className="mt-1 text-sm">{active.suggestion.label}</p>
                  <p className="text-xs text-muted-foreground">
                    {entries.find((e) => e.id === active.suggestion!.entryId)?.counterparty} ·
                    confiança {active.suggestion.confidence}%
                  </p>
                  <Button
                    className="mt-3 w-full"
                    onClick={() => conciliar(active.id, "Conciliado com o título sugerido")}
                  >
                    <Check className="size-4" /> Conciliar em 1 clique
                  </Button>
                </div>
              ) : null}

              {active.kind === "rule" ? (
                <div className="mt-4 flex items-center gap-2 rounded-md border border-accent/40 bg-accent/10 p-3 text-xs">
                  <Zap className="size-4 text-accent" />
                  <span>
                    Regra memorizada:{" "}
                    <strong className="text-foreground">{active.ruleName}</strong> — auto-conciliação
                    ativa para lançamentos recorrentes.
                  </span>
                </div>
              ) : null}

              <div className="mt-5 border-t border-border pt-4">
                <p className="mb-3 text-xs tracking-wide text-muted-foreground uppercase">
                  Criar e categorizar agora
                </p>
                <div className="grid gap-3">
                  <div className="grid gap-2">
                    <Label htmlFor="cat">Categoria</Label>
                    <Select defaultValue="insumos">
                      <SelectTrigger id="cat">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="insumos">Insumos</SelectItem>
                        <SelectItem value="combustivel">Combustível</SelectItem>
                        <SelectItem value="utilidades">Utilidades</SelectItem>
                        <SelectItem value="tarifas">Tarifas bancárias</SelectItem>
                        <SelectItem value="receita">Receita financeira</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="cc">Centro de custo</Label>
                    <Select defaultValue="rateio">
                      <SelectTrigger id="cc">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="soja">Soja 25/26 · Gleba Norte</SelectItem>
                        <SelectItem value="milho">Milho Safrinha · Gleba Leste</SelectItem>
                        <SelectItem value="pecuaria">Pecuária · Retiro Sul</SelectItem>
                        <SelectItem value="rateio">Rateio Indireto</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="regra">Memorizar regra para</Label>
                    <Input id="regra" defaultValue={active.description.split(" ").slice(0, 2).join(" ") + "*"} />
                  </div>
                  <Button
                    variant="secondary"
                    onClick={() => conciliar(active.id, "Lançamento criado e conciliado")}
                  >
                    Criar lançamento e conciliar
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhum movimento pendente.</p>
          )}
        </div>
      </div>
    </AppShell>
  );
}

function Importador() {
  return (
    <Tabs defaultValue="arquivo" className="w-full max-w-md">
      <TabsList>
        <TabsTrigger value="arquivo">
          <Upload className="size-3.5" /> OFX / CSV
        </TabsTrigger>
        <TabsTrigger value="colar">
          <ClipboardPaste className="size-3.5" /> Colar extrato
        </TabsTrigger>
      </TabsList>
      <TabsContent value="arquivo">
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-border bg-surface-2 px-4 py-3 text-xs text-muted-foreground hover:border-primary/50">
          <Upload className="size-4" />
          Arraste o arquivo .ofx ou .csv
          <input type="file" className="hidden" accept=".ofx,.csv" onChange={() => toast.success("Extrato importado (demonstração)")} />
        </label>
      </TabsContent>
      <TabsContent value="colar">
        <Textarea
          rows={3}
          placeholder="Cole aqui as linhas copiadas do Excel: 17/08/2026	TED CARGILL	926.800,00"
          className="text-xs"
          onBlur={(e) => e.target.value && toast.success("Linhas interpretadas (demonstração)")}
        />
      </TabsContent>
    </Tabs>
  );
}