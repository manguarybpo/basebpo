import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { FlaskConical } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { cashflow } from "@/lib/mock-data";
import { brl, brlCompact, num, shortDateBR } from "@/lib/format";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/fluxo-de-caixa")({
  head: () => ({
    meta: [
      { title: "Fluxo de caixa projetado e simulador — AgroBPO Flow" },
      {
        name: "description",
        content:
          "Curva de saldo diária, semanal e mensal com simulação What-If de cotações de commodities e atrasos em recebimentos.",
      },
      { property: "og:title", content: "Fluxo de caixa projetado — AgroBPO Flow" },
      {
        property: "og:description",
        content: "Projete o caixa e simule cenários de oscilação de preços e inadimplência.",
      },
    ],
  }),
  component: FluxoCaixa,
});

function FluxoCaixa() {
  const [visao, setVisao] = useState("diario");
  const [cotacao, setCotacao] = useState([0]);
  const [atraso, setAtraso] = useState([0]);

  const data = useMemo(() => {
    const fatorCot = 1 + (cotacao[0] ?? 0) / 100;
    const fatorAtraso = 1 - (atraso[0] ?? 0) / 100;
    let acc = 0;
    return cashflow.map((p) => {
      const entradas = p.entradas * fatorCot * fatorAtraso;
      acc += entradas - p.saidas;
      return {
        label: shortDateBR(p.date),
        base: p.saldo,
        cenario: Math.round(p.saldo + (entradas - p.entradas)),
        entradas: Math.round(entradas),
        saidas: -p.saidas,
      };
    });
  }, [cotacao, atraso]);

  const saldoFinal = data[data.length - 1]!;
  const delta = saldoFinal.cenario - saldoFinal.base;
  const menor = data.reduce((m, d) => (d.cenario < m.cenario ? d : m), data[0]!);

  return (
    <AppShell
      title="Fluxo de caixa projetado"
      subtitle="Curva de saldo e simulador de cenários What-If"
      actions={
        <Tabs value={visao} onValueChange={setVisao}>
          <TabsList>
            <TabsTrigger value="diario">Diário</TabsTrigger>
            <TabsTrigger value="semanal">Semanal</TabsTrigger>
            <TabsTrigger value="mensal">Mensal</TabsTrigger>
          </TabsList>
        </Tabs>
      }
    >
      <section className="grid gap-4 sm:grid-cols-3">
        <Card label="Saldo projetado no fim do horizonte" value={brl(saldoFinal.cenario)} />
        <Card
          label="Impacto do cenário simulado"
          value={`${delta >= 0 ? "+" : ""}${brl(delta)}`}
          tone={delta >= 0 ? "success" : "destructive"}
        />
        <Card label={`Menor saldo (${menor.label})`} value={brl(menor.cenario)} tone="warning" />
      </section>

      <section className="panel mt-4 p-5">
        <h2 className="mb-4 text-sm font-semibold">Curva de saldo — {visao}</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.45} />
                  <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="label" stroke="var(--color-muted-foreground)" fontSize={12} />
              <YAxis
                stroke="var(--color-muted-foreground)"
                fontSize={12}
                tickFormatter={(v) => brlCompact(Number(v))}
              />
              <Tooltip
                formatter={(v: number) => brl(v)}
                contentStyle={{
                  background: "var(--color-popover)",
                  border: "1px solid var(--color-border)",
                  borderRadius: 8,
                  color: "var(--color-popover-foreground)",
                }}
              />
              <Area
                type="monotone"
                dataKey="base"
                stroke="var(--color-muted-foreground)"
                strokeDasharray="4 4"
                fill="none"
                name="Cenário base"
              />
              <Area
                type="monotone"
                dataKey="cenario"
                stroke="var(--color-primary)"
                strokeWidth={2}
                fill="url(#g)"
                name="Cenário simulado"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <div className="panel p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <FlaskConical className="size-4 text-accent" /> Simulador What-If
          </h2>
          <div className="mt-5 space-y-6">
            <div>
              <Label className="mb-2 flex justify-between text-xs">
                <span>Oscilação das cotações de commodities</span>
                <span className="num text-foreground">
                  {(cotacao[0] ?? 0) > 0 ? "+" : ""}
                  {num(cotacao[0] ?? 0, 0)}%
                </span>
              </Label>
              <Slider min={-30} max={30} step={1} value={cotacao} onValueChange={setCotacao} />
            </div>
            <div>
              <Label className="mb-2 flex justify-between text-xs">
                <span>Atraso / inadimplência em recebimentos</span>
                <span className="num text-foreground">{num(atraso[0] ?? 0, 0)}%</span>
              </Label>
              <Slider min={0} max={50} step={1} value={atraso} onValueChange={setAtraso} />
            </div>
            <p className="rounded-md border border-border bg-surface-2 p-3 text-xs text-muted-foreground">
              Ajuste os controles para ver o impacto imediato na curva de saldo e no menor saldo do
              período.
            </p>
          </div>
        </div>

        <div className="panel p-5">
          <h2 className="mb-4 text-sm font-semibold">Entradas × saídas projetadas</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} stackOffset="sign">
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="label" stroke="var(--color-muted-foreground)" fontSize={12} />
                <YAxis
                  stroke="var(--color-muted-foreground)"
                  fontSize={12}
                  tickFormatter={(v) => brlCompact(Number(v))}
                />
                <Tooltip
                  formatter={(v: number) => brl(Math.abs(v))}
                  contentStyle={{
                    background: "var(--color-popover)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 8,
                    color: "var(--color-popover-foreground)",
                  }}
                />
                <Bar dataKey="entradas" fill="var(--color-primary)" name="Entradas" radius={[3, 3, 0, 0]} />
                <Bar dataKey="saidas" fill="var(--color-accent)" name="Saídas" radius={[0, 0, 3, 3]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
    </AppShell>
  );
}

function Card({
  label,
  value,
  tone = "primary",
}: {
  label: string;
  value: string;
  tone?: "primary" | "success" | "warning" | "destructive";
}) {
  const tones = {
    primary: "text-foreground",
    success: "text-success",
    warning: "text-warning",
    destructive: "text-destructive",
  } as const;
  return (
    <div className="panel p-5">
      <p className="text-xs tracking-wide text-muted-foreground uppercase">{label}</p>
      <p className={`num mt-2 text-2xl font-bold ${tones[tone]}`}>{value}</p>
    </div>
  );
}