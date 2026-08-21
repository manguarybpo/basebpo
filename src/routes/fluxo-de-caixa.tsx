import { useState, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  FileSpreadsheet,
  FileText,
  LineChart as LineChartIcon,
  RefreshCw,
  Sliders,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { useActiveClient } from "@/context/client-context";
import { brl, dateBR } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/fluxo-de-caixa")({
  head: () => ({
    meta: [
      { title: "Fluxo de Caixa Projetado — BPO Flow" },
      {
        name: "description",
        content: "Curva de saldo projetado, simulação de cenários e análise de liquidez.",
      },
    ],
  }),
  component: FluxoDeCaixaPage,
});

export function FluxoDeCaixaPage() {
  const { client } = useActiveClient();

  // Simulador What-If
  const [inadimplenciaSimulada, setInadimplenciaSimulada] = useState(0); // % de atraso
  const [variacaoCommodity, setVariacaoCommodity] = useState(0); // % de oscilação

  const baseFlow = useMemo(() => {
    return [
      { dia: "21/08", entradas: 3500, saidas: 1200, saldo: 24300 },
      { dia: "22/08", entradas: 1200, saidas: 850, saldo: 24650 },
      { dia: "23/08", entradas: 0, saidas: 300, saldo: 24350 },
      { dia: "24/08", entradas: 5800, saidas: 2100, saldo: 28050 },
      { dia: "25/08", entradas: 18000, saidas: 4500, saldo: 41550 },
      { dia: "26/08", entradas: 2200, saidas: 1800, saldo: 41950 },
      { dia: "27/08", entradas: 4100, saidas: 3200, saldo: 42850 },
      { dia: "28/08", entradas: 9500, saidas: 5100, saldo: 47250 },
      { dia: "29/08", entradas: 0, saidas: 600, saldo: 46650 },
      { dia: "30/08", entradas: 12000, saidas: 8400, saldo: 50250 },
    ];
  }, []);

  const simulatedFlow = useMemo(() => {
    return baseFlow.map((item) => {
      const entradasAjustadas = item.entradas * (1 - inadimplenciaSimulada / 100) * (1 + variacaoCommodity / 100);
      return {
        ...item,
        entradas: entradasAjustadas,
        saldo: item.saldo + (entradasAjustadas - item.entradas),
      };
    });
  }, [baseFlow, inadimplenciaSimulada, variacaoCommodity]);

  const exportReport = () => {
    toast.success("Relatório de Fluxo de Caixa exportado com sucesso!");
  };

  return (
    <AppShell
      title="Fluxo de Caixa Projetado"
      subtitle={`Curva de liquidez e projeção diária · Cliente: ${client.name}`}
      actions={
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={exportReport}>
            <Download className="size-4 mr-1" /> Exportar Relatório
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* GRÁFICO DA CURVA DE SALDO DIÁRIO */}
        <div className="panel p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <LineChartIcon className="size-4 text-emerald-500" /> Curva de Liquidez Diária (Projeção 30 Dias)
              </h3>
              <p className="text-xs text-muted-foreground">Saldo acumulado previsto dia a dia</p>
            </div>
            <Badge variant="outline" className="text-xs text-emerald-600 border-emerald-500/30">
              Projeção Segura
            </Badge>
          </div>

          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={simulatedFlow} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSaldo" x1="0" y1="0" x2="0" y2="1">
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
                  fill="url(#colorSaldo)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* SIMULADOR DE CENÁRIOS WHAT-IF */}
        <div className="panel p-5 space-y-4 border-l-4 border-amber-500">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Sliders className="size-4 text-amber-500" /> Simulador de Cenários "What-If"
              </h4>
              <p className="text-xs text-muted-foreground">
                Simule o impacto de atrasos de clientes ou oscilação de commodities no caixa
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

          <div className="grid gap-4 sm:grid-cols-2 pt-2">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold">
                <span>Inadimplência / Atraso nos Recebíveis:</span>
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
              <div className="flex justify-between text-xs font-semibold">
                <span>Oscilação de Preços / Câmbio:</span>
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
