import { useState, useMemo, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  Download,
  FileSpreadsheet,
  FileText,
  LineChart as LineChartIcon,
  Plus,
  RefreshCw,
  Sliders,
  Sparkles,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { useActiveClient } from "@/context/client-context";
import { useAuth } from "@/context/auth-context";
import { brl, dateBR } from "@/lib/format";
import { toCsv, downloadCsv } from "@/lib/csv";
import { fetchFinancialEntries, fetchProperties } from "@/lib/remote";
import { fetchCloudData } from "@/lib/cloud-storage";
import type { FinancialEntry } from "@/routes/lancamentos";
import type { ObligationItem } from "@/routes/obrigacoes";
import type { Property } from "@/routes/imoveis";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/fluxo-de-caixa")({
  head: () => ({
    meta: [
      { title: "Fluxo de Caixa Projetado — BPO Flow" },
      {
        name: "description",
        content: "Curva de saldo projetado e liquidez individual por cliente.",
      },
    ],
  }),
  component: FluxoDeCaixaPage,
});

export function FluxoDeCaixaPage() {
  const { client } = useActiveClient();
  const { user: authUser } = useAuth();

  const obKey = `agrobpo:obligations_v3:${client.id}`;

  const [entries, setEntries] = useState<FinancialEntry[]>([]);
  const [obligations, setObligations] = useState<ObligationItem[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);

  // Simulador What-If
  const [inadimplenciaSimulada, setInadimplenciaSimulada] = useState(0);
  const [variacaoCommodity, setVariacaoCommodity] = useState(0);

  useEffect(() => {
    if (!authUser) {
      setEntries([]);
      setObligations([]);
      setProperties([]);
      return;
    }
    let active = true;
    void Promise.all([
      fetchFinancialEntries(client.id),
      fetchCloudData<ObligationItem>(obKey, client.id, "obligations"),
      fetchProperties(client.id),
    ]).then(([e, o, p]) => {
      if (!active) return;
      setEntries(e);
      setObligations(o);
      setProperties(p);
    });
    return () => {
      active = false;
    };
  }, [authUser?.id, client.id, obKey]);

  const initialBalance = client.balance || 0;

  // GERAÇÃO DINÂMICA DA CURVA DE FLUXO DE CAIXA DO CLIENTE ATIVO
  const dailyFlowData = useMemo(() => {
    const daysMap = new Map<string, { entradas: number; saidas: number }>();

    // Inicializa os 10 dias do ciclo atual, sempre a partir de hoje
    const today = new Date();
    const daysList: string[] = [];
    for (let i = 0; i < 10; i += 1) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      daysList.push(d.toISOString().slice(0, 10));
    }

    daysList.forEach((d) => daysMap.set(d, { entradas: 0, saidas: 0 }));

    // 1. Agrega lançamentos deste cliente
    entries.forEach((e) => {
      const dueDay = e.due;
      if (daysMap.has(dueDay)) {
        const curr = daysMap.get(dueDay)!;
        if (e.type === "receber") curr.entradas += e.amount;
        else curr.saidas += e.amount;
      }
    });

    // 2. Agrega obrigações deste cliente
    obligations.forEach((o) => {
      if (o.status !== "pago" && daysMap.has(o.due)) {
        const curr = daysMap.get(o.due)!;
        curr.saidas += o.amount;
      }
    });

    // 3. Agrega despesas de imóveis deste cliente
    const yearMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
    properties.forEach((p) => {
      (p.expenses || []).forEach((exp) => {
        const dueStr = `${yearMonth}-${String(exp.dueDay || 15).padStart(2, "0")}`;
        if (daysMap.has(dueStr)) {
          const curr = daysMap.get(dueStr)!;
          curr.saidas += exp.amount;
        }
      });
    });

    // Calcula a curva acumulada de saldo dia a dia
    let runningBalance = initialBalance;

    return daysList.map((dateStr) => {
      const { entradas, saidas } = daysMap.get(dateStr) || { entradas: 0, saidas: 0 };

      const entradasAjustadas = entradas * (1 - inadimplenciaSimulada / 100) * (1 + variacaoCommodity / 100);
      runningBalance = runningBalance + entradasAjustadas - saidas;

      const [y, m, d] = dateStr.split("-");
      return {
        date: dateStr,
        dia: `${d}/${m}`,
        entradas: entradasAjustadas,
        saidas,
        saldo: runningBalance,
      };
    });
  }, [entries, obligations, properties, initialBalance, inadimplenciaSimulada, variacaoCommodity]);

  const totalEntradas = dailyFlowData.reduce((s, d) => s + d.entradas, 0);
  const totalSaidas = dailyFlowData.reduce((s, d) => s + d.saidas, 0);
  const saldoFinalProjetado = dailyFlowData[dailyFlowData.length - 1]?.saldo || initialBalance;

  const exportReport = () => {
    const csv = toCsv(
      ["Data", "Entradas (R$)", "Saídas (R$)", "Saldo Projetado (R$)"],
      dailyFlowData.map((d) => ({
        Data: dateBR(d.date),
        "Entradas (R$)": d.entradas.toFixed(2).replace(".", ","),
        "Saídas (R$)": d.saidas.toFixed(2).replace(".", ","),
        "Saldo Projetado (R$)": d.saldo.toFixed(2).replace(".", ","),
      })),
    );
    downloadCsv(`Fluxo_de_Caixa_${client.id}`, csv);
    toast.success(`Relatório de Fluxo de Caixa de ${client.name} exportado com sucesso!`);
  };

  return (
    <AppShell
      title="Fluxo de Caixa Projetado"
      subtitle={`Projeção individual e curva de liquidez · Cliente: ${client.name}`}
      actions={
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={exportReport}>
            <Download className="size-4 mr-1" /> Exportar Relatório (.csv)
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* 3 CARDS DO FLUXO DO CLIENTE */}
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="panel p-5 space-y-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Saldo Inicial em Caixa
            </p>
            <p className="text-2xl font-bold num text-foreground">{brl(initialBalance)}</p>
            <p className="text-xs text-muted-foreground">Posição atual de {client.name}</p>
          </div>
          <div className="panel p-5 space-y-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Saídas Previstas no Ciclo
            </p>
            <p className="text-2xl font-bold num text-destructive">{brl(totalSaidas)}</p>
            <p className="text-xs text-muted-foreground">Contas, obrigações e despesas de imóveis</p>
          </div>
          <div className="panel p-5 space-y-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Saldo Projetado Final
            </p>
            <p
              className={`text-2xl font-bold num ${saldoFinalProjetado >= 0 ? "text-emerald-600" : "text-destructive"}`}
            >
              {brl(saldoFinalProjetado)}
            </p>
            <p className="text-xs text-muted-foreground">Projeção ao fim do período</p>
          </div>
        </section>

        {/* GRÁFICO DE CURVA DE LIQUIDEZ REAL DO CLIENTE */}
        <div className="panel p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <LineChartIcon className="size-4 text-emerald-500" /> Curva de Liquidez Diária: {client.name}
              </h3>
              <p className="text-xs text-muted-foreground">Evolução do saldo acumulado dia a dia</p>
            </div>
            <Badge variant="outline" className="text-xs text-emerald-600 border-emerald-500/30">
              Dados do Cliente Ativo
            </Badge>
          </div>

          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyFlowData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSaldoInd" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="dia" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `R$${v / 1000}k`} />
                <Tooltip
                  formatter={(val: any) => [brl(Number(val)), "Saldo Previsto"]}
                  contentStyle={{
                    backgroundColor: "rgba(15, 23, 42, 0.95)",
                    borderRadius: "8px",
                    border: "none",
                    color: "#fff",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="saldo"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorSaldoInd)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* SIMULADOR WHAT-IF DEDICADO AO CLIENTE */}
        <div className="panel p-5 space-y-4 border-l-4 border-amber-500">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Sliders className="size-4 text-amber-500" /> Simulador de Cenários de Caixa de {client.name}
              </h4>
              <p className="text-xs text-muted-foreground">
                Teste como oscilações de preço ou atrasos afetam o saldo deste cliente
              </p>
            </div>
            <Button
              size="sm"
              variant="ghost"
              className="text-xs h-7"
              onClick={() => {
                setInadimplenciaSimulada(0);
                setVariacaoCommodity(0);
              }}
            >
              <RefreshCw className="size-3 mr-1" /> Resetar
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 pt-2 text-xs">
            <div className="space-y-1.5">
              <div className="flex justify-between font-semibold">
                <span>Atraso de Recebíveis do Cliente:</span>
                <span className="text-destructive font-bold">{inadimplenciaSimulada}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="50"
                step="5"
                value={inadimplenciaSimulada}
                onChange={(e) => setInadimplenciaSimulada(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between font-semibold">
                <span>Oscilação de Preços / Cotações:</span>
                <span className={`font-bold ${variacaoCommodity >= 0 ? "text-emerald-600" : "text-destructive"}`}>
                  {variacaoCommodity > 0 ? `+${variacaoCommodity}%` : `${variacaoCommodity}%`}
                </span>
              </div>
              <input
                type="range"
                min="-30"
                max="30"
                step="5"
                value={variacaoCommodity}
                onChange={(e) => setVariacaoCommodity(Number(e.target.value))}
                className="w-full accent-primary cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
