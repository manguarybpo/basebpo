import { createFileRoute } from "@tanstack/react-router";
import { FileSignature, Download } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ClientScopeNote } from "@/components/ClientScopeNote";
import { useActiveClient } from "@/context/client-context";
import { contracts } from "@/lib/operacoes";
import { brl, dateBR } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/contratos")({
  head: () => ({
    meta: [
      { title: "Gestão de contratos — BPO Flow" },
      { name: "description", content: "Contratos de receita e despesa por cliente, com vigência, indexador, ciclo de faturamento e arquivo anexado." },
      { property: "og:title", content: "Gestão de contratos — BPO Flow" },
      { property: "og:description", content: "Controle vigências, reajustes e ciclos de faturamento dos contratos da carteira." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ContratosPage,
});

const statusStyle: Record<string, string> = {
  vigente: "border-success/30 bg-success/10 text-success",
  vencendo: "border-warning/30 bg-warning/10 text-warning",
  encerrado: "border-border text-muted-foreground",
};

function ContratosPage() {
  const { scopedClientIds, clients, scope } = useActiveClient();
  const rows = contracts.filter((c) => scopedClientIds.includes(c.clientId));
  const receita = rows.filter((r) => r.type === "receita").reduce((s, r) => s + r.amount, 0);
  const despesa = rows.filter((r) => r.type === "despesa").reduce((s, r) => s + r.amount, 0);

  return (
    <AppShell
      title="Contratos"
      subtitle="Vigências, indexadores e ciclos de faturamento"
      actions={
        <Badge variant="outline" className="gap-1 border-primary/40 text-primary">
          <FileSignature className="size-3" /> {rows.length} contratos
        </Badge>
      }
    >
      <ClientScopeNote />
      <section className="mb-4 grid gap-4 sm:grid-cols-3">
        <Card label="Contratos de receita" value={brl(receita)} tone="text-success" />
        <Card label="Contratos de despesa" value={brl(despesa)} tone="text-destructive" />
        <Card
          label="Vencendo em 90 dias"
          value={String(rows.filter((r) => r.status === "vencendo").length)}
          tone="text-warning"
        />
      </section>

      <div className="panel overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Contrato</TableHead>
              {scope === "todos" ? <TableHead>Cliente</TableHead> : null}
              <TableHead>Contraparte</TableHead>
              <TableHead>Vigência</TableHead>
              <TableHead>Ciclo / indexador</TableHead>
              <TableHead className="text-right">Valor</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Arquivo</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((c) => (
              <TableRow key={c.id}>
                <TableCell>
                  <p className="font-medium">{c.title}</p>
                  <p className="num text-xs text-muted-foreground">{c.number}</p>
                </TableCell>
                {scope === "todos" ? (
                  <TableCell className="text-xs text-muted-foreground">
                    {clients.find((x) => x.id === c.clientId)?.name}
                  </TableCell>
                ) : null}
                <TableCell>{c.counterparty}</TableCell>
                <TableCell className="num text-xs">
                  {dateBR(c.start)} → {dateBR(c.end)}
                </TableCell>
                <TableCell className="text-xs">
                  {c.cycle} · {c.indexer}
                </TableCell>
                <TableCell className={`num text-right ${c.type === "receita" ? "text-success" : ""}`}>
                  {brl(c.amount)}
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={statusStyle[c.status]}>
                    {c.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <span className="inline-flex items-center gap-1 text-xs text-primary">
                    <Download className="size-3" /> {c.file}
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </AppShell>
  );
}

function Card({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="panel p-5">
      <p className="text-xs tracking-wide text-muted-foreground uppercase">{label}</p>
      <p className={`num mt-2 text-2xl font-bold ${tone}`}>{value}</p>
    </div>
  );
}