import { useState, useMemo, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ChevronRight,
  Download,
  FileBarChart,
  FileSpreadsheet,
  Layers,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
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
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/dre")({
  head: () => ({
    meta: [
      { title: "DRE Gerencial — BPO Flow" },
      {
        name: "description",
        content: "Demonstração do Resultado do Exercício calculada individualmente por cliente.",
      },
    ],
  }),
  component: DrePage,
});

type DreRow = {
  id: string;
  code: string;
  name: string;
  amount: number;
  percentage: number;
  type: "header" | "item" | "total";
  details?: Array<{ date: string; desc: string; amount: number; doc?: string }>;
};

export function DrePage() {
  const { client } = useActiveClient();
  const { user: authUser } = useAuth();

  const obKey = `agrobpo:obligations_v3:${client.id}`;

  const [entries, setEntries] = useState<FinancialEntry[]>([]);
  const [obligations, setObligations] = useState<ObligationItem[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [selectedRow, setSelectedRow] = useState<DreRow | null>(null);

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

  // CÁLCULO CONTÁBIL 100% DERIVADO DOS DADOS DO CLIENTE ATIVO
  const dreData: DreRow[] = useMemo(() => {
    // 1. Receitas
    const receitasList = entries.filter((e) => e.type === "receber");
    const totalReceitaBruta = receitasList.reduce((s, e) => s + e.amount, 0) || 0;

    // 2. Tributos
    const tributosList = obligations.filter(
      (o) => o.category === "Tributo" || o.title.includes("DAS") || o.title.includes("Imposto"),
    );
    const totalTributos = tributosList.reduce((s, o) => s + o.amount, 0) || 0;

    // 3. Receita Líquida
    const receitaLiquida = totalReceitaBruta - totalTributos;

    // 4. Custos e Fornecedores
    const custosList = entries.filter(
      (e) => e.type === "pagar" && !e.category?.includes("Moradia") && !e.category?.includes("Imóvel"),
    );
    const totalCustos = custosList.reduce((s, e) => s + e.amount, 0) || 0;

    // 5. Lucro Bruto
    const lucroBruto = receitaLiquida - totalCustos;

    // 6. Despesas de Imóveis & Administrativas
    const now = new Date();
    const yearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const imoveisExpenses: Array<{ date: string; desc: string; amount: number; doc?: string }> = [];
    properties.forEach((p) => {
      (p.expenses || []).forEach((exp) => {
        imoveisExpenses.push({
          date: `${yearMonth}-${String(exp.dueDay || 15).padStart(2, "0")}`,
          desc: `${exp.description} (${p.name})`,
          amount: -exp.amount,
          doc: exp.category,
        });
      });
    });

    const totalDespesasImoveis = imoveisExpenses.reduce((s, exp) => s + Math.abs(exp.amount), 0);

    // 7. Lucro Líquido / EBITDA
    const lucroLiquido = lucroBruto - totalDespesasImoveis;

    const getPerc = (val: number) => (totalReceitaBruta > 0 ? (val / totalReceitaBruta) * 100 : 0);

    return [
      {
        id: "1",
        code: "1",
        name: "RECEITA OPERACIONAL BRUTA",
        amount: totalReceitaBruta,
        percentage: 100,
        type: "header",
      },
      {
        id: "1.1",
        code: "1.1",
        name: "(+) Receitas de Vendas / Honorários / Salários",
        amount: totalReceitaBruta,
        percentage: getPerc(totalReceitaBruta),
        type: "item",
        details: receitasList.map((e) => ({
          date: dateBR(e.due),
          desc: e.description,
          amount: e.amount,
          doc: e.counterparty,
        })),
      },
      {
        id: "2",
        code: "2",
        name: "(-) DEDUÇÕES E TRIBUTOS SOBRE RECEITA",
        amount: -totalTributos,
        percentage: -getPerc(totalTributos),
        type: "header",
      },
      {
        id: "2.1",
        code: "2.1",
        name: "Impostos, Guias DAS & Tributos",
        amount: -totalTributos,
        percentage: -getPerc(totalTributos),
        type: "item",
        details: tributosList.map((t) => ({ date: dateBR(t.due), desc: t.title, amount: -t.amount, doc: t.category })),
      },
      {
        id: "3",
        code: "3",
        name: "(=) RECEITA OPERACIONAL LÍQUIDA",
        amount: receitaLiquida,
        percentage: getPerc(receitaLiquida),
        type: "total",
      },
      {
        id: "4",
        code: "4",
        name: "(-) CUSTOS OPERACIONAIS & FORNECEDORES",
        amount: -totalCustos,
        percentage: -getPerc(totalCustos),
        type: "header",
      },
      {
        id: "4.1",
        code: "4.1",
        name: "Fornecedores, Insumos & Serviços Contratados",
        amount: -totalCustos,
        percentage: -getPerc(totalCustos),
        type: "item",
        details: custosList.map((c) => ({
          date: dateBR(c.due),
          desc: c.description,
          amount: -c.amount,
          doc: c.counterparty,
        })),
      },
      {
        id: "5",
        code: "5",
        name: "(=) LUCRO BRUTO",
        amount: lucroBruto,
        percentage: getPerc(lucroBruto),
        type: "total",
      },
      {
        id: "6",
        code: "6",
        name: "(-) DESPESAS FIXAS & IMÓVEIS",
        amount: -totalDespesasImoveis,
        percentage: -getPerc(totalDespesasImoveis),
        type: "header",
      },
      {
        id: "6.1",
        code: "6.1",
        name: "Condomínio, IPTU, Aluguel & Contas de Imóveis",
        amount: -totalDespesasImoveis,
        percentage: -getPerc(totalDespesasImoveis),
        type: "item",
        details: imoveisExpenses,
      },
      {
        id: "7",
        code: "7",
        name: "(=) RESULTADO LÍQUIDO DO PERÍODO (EBITDA)",
        amount: lucroLiquido,
        percentage: getPerc(lucroLiquido),
        type: "total",
      },
    ];
  }, [entries, obligations, properties]);

  const handleExport = () => {
    const csv = toCsv(
      ["Código", "Linha", "Valor (R$)", "% da Receita"],
      dreData.map((row) => ({
        Código: row.code,
        Linha: row.name,
        "Valor (R$)": row.amount.toFixed(2).replace(".", ","),
        "% da Receita": `${row.percentage.toFixed(1)}%`,
      })),
    );
    downloadCsv(`DRE_${client.id}`, csv);
    toast.success(`DRE de ${client.name} exportado com sucesso!`);
  };

  return (
    <AppShell
      title="DRE Gerencial"
      subtitle={`Demonstração contábil com Drill-Down exclusivo de ${client.name}`}
      actions={
        <Button size="sm" onClick={handleExport}>
          <Download className="size-4 mr-1" /> Exportar DRE (.csv)
        </Button>
      }
    >
      <div className="panel overflow-hidden border border-border p-0">
        <div className="bg-secondary/40 px-6 py-4 border-b border-border flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-foreground">
            DRE Gerencial Individual — {client.name} (
            {new Date().toLocaleDateString("pt-BR", { month: "long", year: "numeric" })})
          </span>
          <span className="text-xs text-muted-foreground">Clique nas linhas com seta para abrir os lançamentos</span>
        </div>

        <div className="divide-y divide-border/60 text-sm">
          {dreData.map((row) => {
            const isTotal = row.type === "total";
            const isHeader = row.type === "header";
            const hasDetails = Boolean(row.details && row.details.length > 0);

            return (
              <div
                key={row.id}
                onClick={() => hasDetails && setSelectedRow(row)}
                className={`flex items-center justify-between px-6 py-3 transition-colors ${
                  isTotal
                    ? "bg-primary/10 font-bold text-foreground"
                    : isHeader
                      ? "bg-secondary/20 font-semibold text-muted-foreground text-xs uppercase"
                      : hasDetails
                        ? "hover:bg-secondary/40 cursor-pointer"
                        : ""
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-muted-foreground w-12">{row.code}</span>
                  <span className={isTotal ? "text-base font-bold text-foreground" : "text-foreground"}>
                    {row.name}
                  </span>
                  {hasDetails && <ChevronRight className="size-3.5 text-primary" />}
                </div>

                <div className="flex items-center gap-8">
                  <span className="text-xs text-muted-foreground font-mono w-16 text-right">
                    {row.percentage.toFixed(1)}%
                  </span>
                  <span
                    className={`num font-bold text-right w-28 ${row.amount > 0 ? "text-emerald-600" : row.amount < 0 ? "text-destructive" : "text-foreground"}`}
                  >
                    {brl(row.amount)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* MODAL DE DRILL-DOWN: DETALHAMENTO DAS TRANSAÇÕES REAIS */}
      <Dialog open={!!selectedRow} onOpenChange={(open) => !open && setSelectedRow(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold flex items-center gap-2">
              <FileBarChart className="size-4 text-primary" /> Transações de: {selectedRow?.name}
            </DialogTitle>
            <DialogDescription>
              Lançamentos de {client.name} somando{" "}
              <strong className="text-foreground">{selectedRow ? brl(selectedRow.amount) : ""}</strong>.
            </DialogDescription>
          </DialogHeader>

          <div className="divide-y divide-border text-xs py-2 max-h-64 overflow-y-auto">
            {selectedRow?.details?.map((d, idx) => (
              <div key={idx} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-semibold text-foreground">{d.desc}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {d.date} · Doc: {d.doc || "—"}
                  </p>
                </div>
                <span className={`num font-bold ${d.amount > 0 ? "text-emerald-600" : "text-destructive"}`}>
                  {brl(d.amount)}
                </span>
              </div>
            ))}

            {(!selectedRow?.details || selectedRow.details.length === 0) && (
              <p className="py-6 text-center text-xs text-muted-foreground">
                Nenhum lançamento registrado nesta linha.
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
