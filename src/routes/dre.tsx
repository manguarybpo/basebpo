import { createFileRoute } from "@tanstack/react-router";
import { Fragment, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useActiveClient } from "@/context/client-context";
import { commodities, dre, totalHectares } from "@/lib/mock-data";
import { brl, dateBR, num } from "@/lib/format";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/dre")({
  head: () => ({
    meta: [
      { title: "DRE gerencial com drill-down — AgroBPO Flow" },
      {
        name: "description",
        content:
          "DRE interativa: clique na linha para ver as transações de origem e alterne entre Reais e sacas por hectare.",
      },
      { property: "og:title", content: "DRE gerencial com drill-down — AgroBPO Flow" },
      {
        property: "og:description",
        content: "Resultado gerencial do produtor rural em R$ ou sc/ha.",
      },
    ],
  }),
  component: Dre,
});

function Dre() {
  const { client } = useActiveClient();
  const [metric, setMetric] = useState<"brl" | "scha">("brl");
  const [open, setOpen] = useState<string[]>(["d5"]);
  const ha = totalHectares(client.id) || 1;
  const soja = commodities.find((c) => c.id === "soja")!.price;

  const fmt = (v: number) =>
    metric === "brl" ? brl(v) : `${num(v / soja / ha, 2)} sc/ha`;

  const toggle = (id: string) =>
    setOpen((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]));

  return (
    <AppShell
      title="DRE gerencial"
      subtitle={`Resultado do exercício com drill-down · ${num(ha, 0)} ha · soja a ${brl(soja)}/sc`}
      actions={
        <Tabs value={metric} onValueChange={(v) => setMetric(v as "brl" | "scha")}>
          <TabsList>
            <TabsTrigger value="brl">Reais (R$)</TabsTrigger>
            <TabsTrigger value="scha">Sacas por hectare</TabsTrigger>
          </TabsList>
        </Tabs>
      }
    >
      <div className="panel overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b border-border text-xs text-muted-foreground">
            <tr>
              <th className="px-5 py-3 text-left font-medium">Conta gerencial</th>
              <th className="px-5 py-3 text-right font-medium">
                {metric === "brl" ? "Valor (R$)" : "Equivalente (sc/ha)"}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {dre.map((line) => {
              const expandable = Boolean(line.children?.length);
              const isOpen = open.includes(line.id);
              return (
                <Fragment key={line.id}>
                  <tr
                    onClick={() => expandable && toggle(line.id)}
                    className={`${expandable ? "cursor-pointer hover:bg-secondary/50" : ""} ${line.level === 0 ? "bg-surface-2/60 font-semibold" : ""}`}
                  >
                    <td className={`px-5 py-3 ${line.level === 1 ? "pl-10" : ""}`}>
                      <span className="flex items-center gap-2">
                        {expandable ? (
                          isOpen ? (
                            <ChevronDown className="size-4 text-muted-foreground" />
                          ) : (
                            <ChevronRight className="size-4 text-muted-foreground" />
                          )
                        ) : null}
                        {line.label}
                      </span>
                    </td>
                    <td
                      className={`num px-5 py-3 text-right ${line.value < 0 ? "text-destructive" : line.kind === "receita" || line.id === "d12" ? "text-success" : ""}`}
                    >
                      {fmt(line.value)}
                    </td>
                  </tr>
                  {expandable && isOpen
                    ? line.children!.map((c, i) => (
                        <tr key={`${line.id}-${i}`} className="bg-background/40 text-xs">
                          <td className="py-2 pr-5 pl-16">
                            <span className="text-foreground">{c.desc}</span>
                            <span className="ml-2 text-muted-foreground">
                              {dateBR(c.date)} · {c.costCenter}
                            </span>
                          </td>
                          <td className="num px-5 py-2 text-right text-muted-foreground">
                            {fmt(c.value)}
                          </td>
                        </tr>
                      ))
                    : null}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        Clique nas linhas analíticas para abrir as transações de origem. A conversão em sc/ha usa a
        cotação da soja do dia e a área total do cliente ativo.
      </p>
    </AppShell>
  );
}