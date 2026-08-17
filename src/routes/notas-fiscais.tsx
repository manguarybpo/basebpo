import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ReceiptText, Download } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ClientScopeNote } from "@/components/ClientScopeNote";
import { useActiveClient } from "@/context/client-context";
import { nfes } from "@/lib/operacoes";
import { brl, dateBR } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/notas-fiscais")({
  head: () => ({
    meta: [
      { title: "Notas fiscais — BPO Flow" },
      { name: "description", content: "Notas fiscais de entrada e saída (NF-e, NFS-e, NFP-e) com impostos, status de autorização e XML/PDF anexados." },
      { property: "og:title", content: "Notas fiscais — BPO Flow" },
      { property: "og:description", content: "Controle de NF-e, NFS-e e NFP-e por cliente e competência." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NotasPage,
});

const statusStyle: Record<string, string> = {
  autorizada: "border-success/30 bg-success/10 text-success",
  pendente: "border-warning/30 bg-warning/10 text-warning",
  cancelada: "border-destructive/30 bg-destructive/10 text-destructive",
};

function NotasPage() {
  const { scopedClientIds, clients, scope } = useActiveClient();
  const [tab, setTab] = useState("todas");
  const [q, setQ] = useState("");
  const rows = nfes
    .filter((n) => scopedClientIds.includes(n.clientId))
    .filter((n) => (tab === "todas" ? true : n.kind === tab))
    .filter((n) => `${n.number} ${n.partner}`.toLowerCase().includes(q.toLowerCase()));

  const entrada = rows.filter((n) => n.kind === "entrada").reduce((s, n) => s + n.amount, 0);
  const saida = rows.filter((n) => n.kind === "saida").reduce((s, n) => s + n.amount, 0);
  const impostos = rows.reduce((s, n) => s + n.tax, 0);

  return (
    <AppShell
      title="Notas fiscais"
      subtitle="Entradas e saídas, impostos e arquivos para pagamento"
      actions={
        <Badge variant="outline" className="gap-1 border-primary/40 text-primary">
          <ReceiptText className="size-3" /> {rows.length} documentos
        </Badge>
      }
    >
      <ClientScopeNote />
      <section className="mb-4 grid gap-4 sm:grid-cols-3">
        <Box label="Total entradas" value={brl(entrada)} tone="text-destructive" />
        <Box label="Total saídas" value={brl(saida)} tone="text-success" />
        <Box label="Impostos destacados" value={brl(impostos)} tone="text-warning" />
      </section>

      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="todas">Todas</TabsTrigger>
            <TabsTrigger value="entrada">Entradas</TabsTrigger>
            <TabsTrigger value="saida">Saídas</TabsTrigger>
          </TabsList>
        </Tabs>
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por número ou parceiro"
          className="h-10 w-full sm:w-72"
        />
      </div>

      <div className="panel overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Documento</TableHead>
              {scope === "todos" ? <TableHead>Cliente</TableHead> : null}
              <TableHead>Parceiro</TableHead>
              <TableHead>Emissão</TableHead>
              <TableHead className="text-right">Valor</TableHead>
              <TableHead className="text-right">Impostos</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Arquivo</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((n) => (
              <TableRow key={n.id}>
                <TableCell>
                  <p className="font-medium">
                    {n.model} nº {n.number}
                  </p>
                  <p className="text-xs text-muted-foreground">{n.kind}</p>
                </TableCell>
                {scope === "todos" ? (
                  <TableCell className="text-xs text-muted-foreground">
                    {clients.find((c) => c.id === n.clientId)?.name}
                  </TableCell>
                ) : null}
                <TableCell>{n.partner}</TableCell>
                <TableCell className="num text-xs">{dateBR(n.issued)}</TableCell>
                <TableCell className="num text-right">{brl(n.amount)}</TableCell>
                <TableCell className="num text-right text-muted-foreground">{brl(n.tax)}</TableCell>
                <TableCell>
                  <Badge variant="outline" className={statusStyle[n.status]}>
                    {n.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <span className="inline-flex items-center gap-1 text-xs text-primary">
                    <Download className="size-3" /> {n.file}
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

function Box({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="panel p-5">
      <p className="text-xs tracking-wide text-muted-foreground uppercase">{label}</p>
      <p className={`num mt-2 text-2xl font-bold ${tone}`}>{value}</p>
    </div>
  );
}