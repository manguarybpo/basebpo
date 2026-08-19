import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronDown, ChevronRight, Download, FileSpreadsheet, Sprout } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useActiveClient } from "@/context/client-context";
import { entries } from "@/lib/mock-data";
import { brl, dateBR } from "@/lib/format";

export const Route = createFileRoute("/dre")({
  component: DrePage,
});

export function DrePage() {
  const { client } = useActiveClient();
  const [unitMode, setUnitMode] = useState<"brl" | "saca">("brl");
  const [expandedRow, setExpandedRow] = useState<string | null>("Insumos");

  const clientEntries = entries.filter((e) => e.clientId === client.id);
  const sacaPrice = 132.4; // Cotação soja
  const totalHectares = 1200; // Área exemplo

  const formatValue = (v: number) => {
    if (unitMode === "saca") {
      const sacas = v / sacaPrice;
      const perHa = sacas / totalHectares;
      return `${perHa.toFixed(1)} sc/ha`;
    }
    return brl(v);
  };

  const receitaBruta = clientEntries.filter((e) => e.type === "receber").reduce((s, e) => s + e.amount, 0);
  const insumos = clientEntries.filter((e) => e.category === "Insumos").reduce((s, e) => s + e.amount, 0);
  const combustivel = clientEntries.filter((e) => e.category === "Combustível").reduce((s, e) => s + e.amount, 0);
  const arrendamento = clientEntries.filter((e) => e.category === "Arrendamento").reduce((s, e) => s + e.amount, 0);
  const utilidades = clientEntries.filter((e) => e.category === "Utilidades").reduce((s, e) => s + e.amount, 0);

  const custosDiretos = insumos + combustivel + arrendamento;
  const lucroBruto = receitaBruta - custosDiretos;
  const resultadoLiquido = lucroBruto - utilidades;
  const margem = receitaBruta ? Math.round((resultadoLiquido / receitaBruta) * 100) : 0;

  const dreLines = [
    {
      id: "rec",
      label: "(=) RECEITA BRUTA OPERACIONAL",
      amount: receitaBruta,
      isHeader: true,
      category: "Venda de grãos",
    },
    { id: "ins", label: "(-) Insumos e Defensivos", amount: -insumos, indent: true, category: "Insumos" },
    {
      id: "comb",
      label: "(-) Combustíveis e Lubrificantes",
      amount: -combustivel,
      indent: true,
      category: "Combustível",
    },
    { id: "arr", label: "(-) Arrendamentos Agrícolas", amount: -arrendamento, indent: true, category: "Arrendamento" },
    { id: "lb", label: "(=) LUCRO BRUTO OPERACIONAL", amount: lucroBruto, isHeader: true },
    {
      id: "util",
      label: "(-) Despesas Administrativas e Utilidades",
      amount: -utilidades,
      indent: true,
      category: "Utilidades",
    },
    { id: "res", label: "(=) RESULTADO LÍQUIDO DO EXERCÍCIO", amount: resultadoLiquido, isTotal: true },
  ];

  return (
    <AppShell
      title="DRE Gerencial Analítico"
      subtitle={`Demonstração de resultado por competência e safra · ${client.name}`}
      actions={
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setUnitMode((m) => (m === "brl" ? "saca" : "brl"))}>
            <Sprout className="size-4" /> Exibição: {unitMode === "brl" ? "Reais (R$)" : "Sacas/ha (sc/ha)"}
          </Button>
          <Button variant="outline">
            <Download className="size-4" /> Exportar PDF
          </Button>
        </div>
      }
    >
      <div className="panel p-5 space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Margem Líquida</p>
            <p className="text-2xl font-bold text-primary">{margem}% de Margem Operacional</p>
          </div>
          <Badge variant="outline" className="border-primary/40 text-primary">
            Cotação Base Soja: {brl(sacaPrice)} / saca
          </Badge>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Estrutura de Contas</th>
                <th className="px-4 py-3 text-right">Valor ({unitMode === "brl" ? "R$" : "sc/ha"})</th>
                <th className="px-4 py-3 text-right">% Receita</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {dreLines.map((row) => {
                const isExpanded = expandedRow === row.category;
                const pct = receitaBruta ? Math.round((Math.abs(row.amount) / receitaBruta) * 100) : 0;
                const items = row.category ? clientEntries.filter((e) => e.category === row.category) : [];

                return (
                  <div key={row.id} className="contents">
                    <tr
                      onClick={() => row.category && setExpandedRow(isExpanded ? null : row.category)}
                      className={`transition-colors hover:bg-secondary/40 ${
                        row.isTotal ? "bg-primary/10 font-bold" : row.isHeader ? "bg-secondary/50 font-semibold" : ""
                      } ${row.category ? "cursor-pointer" : ""}`}
                    >
                      <td
                        className={`px-4 py-3 flex items-center gap-2 ${row.indent ? "pl-8 text-muted-foreground" : ""}`}
                      >
                        {row.category ? (
                          isExpanded ? (
                            <ChevronDown className="size-4 text-primary" />
                          ) : (
                            <ChevronRight className="size-4" />
                          )
                        ) : null}
                        {row.label}
                      </td>
                      <td className={`num px-4 py-3 text-right ${row.amount > 0 ? "text-success" : ""}`}>
                        {formatValue(row.amount)}
                      </td>
                      <td className="num px-4 py-3 text-right text-xs text-muted-foreground">{pct}%</td>
                    </tr>

                    {/* DRILL-DOWN ANALÍTICO DE LANÇAMENTOS */}
                    {isExpanded && items.length > 0 && (
                      <tr>
                        <td colSpan={3} className="bg-secondary/20 p-4 pl-12">
                          <div className="rounded border border-border bg-background p-3 space-y-2">
                            <p className="text-xs font-semibold text-muted-foreground uppercase">
                              Lançamentos Analíticos em "{row.category}"
                            </p>
                            <div className="divide-y divide-border text-xs">
                              {items.map((it) => (
                                <div key={it.id} className="flex justify-between py-1.5">
                                  <span>
                                    {it.description} ({it.counterparty})
                                  </span>
                                  <span className="num font-semibold">{brl(it.amount)}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </div>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
