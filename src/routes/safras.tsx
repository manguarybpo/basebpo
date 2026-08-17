import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Layers, Split } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useActiveClient } from "@/context/client-context";
import { glebas } from "@/lib/mock-data";
import { brl, num } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/safras")({
  head: () => ({
    meta: [
      { title: "Safras, glebas e rateio de custos — AgroBPO Flow" },
      {
        name: "description",
        content:
          "Segmentação por safra, cultura e talhão com rateio automático de custos indiretos proporcional aos hectares.",
      },
      { property: "og:title", content: "Safras, glebas e rateio de custos — AgroBPO Flow" },
      {
        property: "og:description",
        content: "Centros de custo agro com distribuição proporcional de despesas compartilhadas.",
      },
    ],
  }),
  component: Safras,
});

function Safras() {
  const { client } = useActiveClient();
  const areas = glebas.filter((g) => g.clientId === client.id);
  const totalHa = areas.reduce((s, g) => s + g.hectares, 0) || 1;
  const [despesa, setDespesa] = useState(74880);

  return (
    <AppShell
      title="Safras, glebas & centros de custo"
      subtitle="Segmentação por safra/cultura/talhão e rateio automático de custos indiretos"
    >
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {areas.map((g) => {
          const margem = g.revenue - g.directCost;
          const custoHa = g.directCost / g.hectares;
          return (
            <article key={g.id} className="panel field-gradient p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-base font-semibold">{g.name}</h2>
                  <p className="text-xs text-muted-foreground">
                    {g.crop} · Safra {g.season}
                  </p>
                </div>
                <Badge variant="outline" className="num border-primary/40 text-primary">
                  {num(g.hectares, 0)} ha
                </Badge>
              </div>
              <dl className="num mt-4 space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Receita</dt>
                  <dd className="text-success">{brl(g.revenue)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Custo direto</dt>
                  <dd>{brl(g.directCost)}</dd>
                </div>
                <div className="flex justify-between border-t border-border pt-1.5 font-semibold">
                  <dt>Margem</dt>
                  <dd className={margem >= 0 ? "text-success" : "text-destructive"}>{brl(margem)}</dd>
                </div>
                <div className="flex justify-between text-xs text-muted-foreground">
                  <dt>Custo por hectare</dt>
                  <dd>{brl(custoHa)}</dd>
                </div>
                {g.yieldScHa ? (
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <dt>Produtividade</dt>
                    <dd>{num(g.yieldScHa, 0)} sc/ha</dd>
                  </div>
                ) : null}
              </dl>
            </article>
          );
        })}
        {!areas.length ? (
          <p className="text-sm text-muted-foreground">
            Este cliente não possui glebas cadastradas.
          </p>
        ) : null}
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <div className="panel p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Split className="size-4 text-primary" /> Simulador de rateio
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Custos indiretos (combustível, energia da sede, administração) distribuídos
            proporcionalmente à área em hectares.
          </p>
          <div className="mt-4 grid gap-2">
            <Label htmlFor="desp">Despesa indireta a ratear</Label>
            <Input
              id="desp"
              inputMode="numeric"
              className="num"
              value={despesa}
              onChange={(e) => setDespesa(Number(e.target.value.replace(/\D/g, "")) || 0)}
            />
            <p className="num text-xs text-muted-foreground">
              {brl(despesa)} sobre {num(totalHa, 0)} ha = {brl(despesa / totalHa)} por hectare
            </p>
          </div>
        </div>

        <div className="panel overflow-hidden">
          <header className="flex items-center gap-2 border-b border-border px-5 py-4">
            <Layers className="size-4 text-primary" />
            <h2 className="text-sm font-semibold">Distribuição do rateio</h2>
          </header>
          <ul className="divide-y divide-border">
            {areas.map((g) => {
              const pct = (g.hectares / totalHa) * 100;
              return (
                <li key={g.id} className="px-5 py-3">
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span>
                      {g.name} <span className="text-xs text-muted-foreground">· {g.crop}</span>
                    </span>
                    <span className="num">
                      {brl((despesa * g.hectares) / totalHa)}{" "}
                      <span className="text-xs text-muted-foreground">({num(pct, 1)}%)</span>
                    </span>
                  </div>
                  <Progress value={pct} className="h-1.5" />
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </AppShell>
  );
}