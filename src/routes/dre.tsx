import { useState, useMemo } from "react";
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
import { brl } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/dre")({
  head: () => ({
    meta: [
      { title: "DRE Gerencial — BPO Flow" },
      {
        name: "description",
        content: "Demonstração do Resultado do Exercício com drill-down de lançamentos.",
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
  const [selectedRow, setSelectedRow] = useState<DreRow | null>(null);

  const dreData: DreRow[] = useMemo(() => {
    return [
      { id: "1", code: "1", name: "RECEITA OPERACIONAL BRUTA", amount: 48500, percentage: 100, type: "header" },
      {
        id: "1.1",
        code: "1.1",
        name: "(+) Prestação de Serviços / Vendas",
        amount: 48500,
        percentage: 100,
        type: "item",
        details: [
          { date: "10/08/2026", desc: "Honorários BPO & Gestão Financeira", amount: 28500, doc: "NFSe-118" },
          { date: "15/08/2026", desc: "Contrato de Consultoria Mensal", amount: 20000, doc: "NFSe-119" },
        ],
      },
      {
        id: "2",
        code: "2",
        name: "(-) DEDUÇÕES E TRIBUTOS SOBRE RECEITA",
        amount: -2910,
        percentage: -6,
        type: "header",
      },
      {
        id: "2.1",
        code: "2.1",
        name: "Simples Nacional / Impostos",
        amount: -2910,
        percentage: -6,
        type: "item",
        details: [{ date: "20/08/2026", desc: "Guia DAS Simples Nacional", amount: -2910, doc: "DAS-082026" }],
      },
      { id: "3", code: "3", name: "(=) RECEITA OPERACIONAL LÍQUIDA", amount: 45590, percentage: 94, type: "total" },
      {
        id: "4",
        code: "4",
        name: "(-) CUSTOS OPERACIONAIS & INSUMOS",
        amount: -8400,
        percentage: -17.3,
        type: "header",
      },
      {
        id: "4.1",
        code: "4.1",
        name: "Insumos & Licenças Operacionais",
        amount: -8400,
        percentage: -17.3,
        type: "item",
        details: [
          { date: "12/08/2026", desc: "Licenças de Software e Nuvem", amount: -3900, doc: "NF-8812" },
          { date: "14/08/2026", desc: "Serviços Terceirizados", amount: -4500, doc: "NF-9901" },
        ],
      },
      { id: "5", code: "5", name: "(=) LUCRO BRUTO", amount: 37190, percentage: 76.7, type: "total" },
      {
        id: "6",
        code: "6",
        name: "(-) DESPESAS ADMINISTRATIVAS & IMÓVEIS",
        amount: -6850,
        percentage: -14.1,
        type: "header",
      },
      {
        id: "6.1",
        code: "6.1",
        name: "Condomínio, Aluguel & Energia (Imóveis)",
        amount: -4200,
        percentage: -8.6,
        type: "item",
        details: [
          { date: "16/08/2026", desc: "Aluguel Escritório Central", amount: -1800, doc: "Boleto" },
          { date: "21/08/2026", desc: "Fatura BRK Água", amount: -263.97, doc: "Guia" },
          { date: "26/08/2026", desc: "Energisa Energia Elétrica", amount: -378.37, doc: "Guia" },
        ],
      },
      {
        id: "6.2",
        code: "6.2",
        name: "Internet, Telefonia & Manutenção",
        amount: -2650,
        percentage: -5.5,
        type: "item",
        details: [{ date: "25/08/2026", desc: "Pronto Fibra Internet", amount: -119.9, doc: "Boleto" }],
      },
      {
        id: "7",
        code: "7",
        name: "(=) RESULTADO OPERACIONAL (EBITDA)",
        amount: 30340,
        percentage: 62.6,
        type: "total",
      },
      { id: "8", code: "8", name: "(=) LUCRO LÍQUIDO DO EXERCÍCIO", amount: 30340, percentage: 62.6, type: "total" },
    ];
  }, []);

  return (
    <AppShell
      title="DRE Gerencial"
      subtitle={`Demonstração do Resultado com Drill-Down interativo · Cliente: ${client.name}`}
      actions={
        <Button size="sm" onClick={() => toast.success("DRE exportado com sucesso!")}>
          <Download className="size-4 mr-1" /> Exportar DRE (.xlsx)
        </Button>
      }
    >
      <div className="panel overflow-hidden border border-border p-0">
        <div className="bg-secondary/40 px-6 py-4 border-b border-border flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-foreground">
            Estrutura Contábil Gerencial — Agosto/2026
          </span>
          <span className="text-xs text-muted-foreground">Clique nas linhas com seta para abrir o detalhamento</span>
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
                    {row.percentage > 0 ? `${row.percentage.toFixed(1)}%` : `${row.percentage.toFixed(1)}%`}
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

      {/* MODAL DE DRILL-DOWN (DETALHAMENTO DA LINHA DO DRE) */}
      <Dialog open={!!selectedRow} onOpenChange={(open) => !open && setSelectedRow(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold flex items-center gap-2">
              <FileBarChart className="size-4 text-primary" /> Detalhamento: {selectedRow?.name}
            </DialogTitle>
            <DialogDescription>
              Transações que compõem o total de{" "}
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
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
