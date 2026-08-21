import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Barcode, Copy, Download } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { AvisarCliente } from "@/components/AvisarCliente";
import { ClientScopeNote } from "@/components/ClientScopeNote";
import { useActiveClient } from "@/context/client-context";
import { boletos } from "@/lib/operacoes";
import { brl, dateBR } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/boletos")({
  head: () => ({
    meta: [
      { title: "Boletos a pagar — BPO Flow" },
      { name: "description", content: "Boletos por cliente com linha digitável, vencimento, status e PDF anexado para pagamento." },
      { property: "og:title", content: "Boletos a pagar — BPO Flow" },
      { property: "og:description", content: "Copie a linha digitável e acompanhe vencidos, a pagar e pagos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BoletosPage,
});

const statusStyle: Record<string, string> = {
  a_pagar: "border-warning/30 bg-warning/10 text-warning",
  pago: "border-success/30 bg-success/10 text-success",
  vencido: "border-destructive/30 bg-destructive/10 text-destructive",
};
const statusLabel: Record<string, string> = { a_pagar: "A pagar", pago: "Pago", vencido: "Vencido" };

function BoletosPage() {
  const { scopedClientIds, clients, scope } = useActiveClient();
  const [tab, setTab] = useState("todos");
  const rows = boletos
    .filter((b) => scopedClientIds.includes(b.clientId))
    .filter((b) => (tab === "todos" ? true : b.status === tab));
  const total = rows.filter((b) => b.status !== "pago").reduce((s, b) => s + b.amount, 0);

  return (
    <AppShell
      title="Boletos"
      subtitle="Fila de pagamento com linha digitável e arquivo anexado"
      actions={
        <Badge variant="outline" className="gap-1 border-primary/40 text-primary">
          <Barcode className="size-3" /> {brl(total)} em aberto
        </Badge>
      }
    >
      <ClientScopeNote />
      <Tabs value={tab} onValueChange={setTab} className="mb-4">
        <TabsList>
          <TabsTrigger value="todos">Todos</TabsTrigger>
          <TabsTrigger value="a_pagar">A pagar</TabsTrigger>
          <TabsTrigger value="vencido">Vencidos</TabsTrigger>
          <TabsTrigger value="pago">Pagos</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="grid gap-3 lg:grid-cols-2">
        {rows.map((b) => (
          <article key={b.id} className="panel p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-medium">{b.payee}</p>
                <p className="text-xs text-muted-foreground">
                  {b.bank} · vence {dateBR(b.due)}
                  {scope === "todos"
                    ? ` · ${clients.find((c) => c.id === b.clientId)?.name ?? ""}`
                    : ""}
                </p>
              </div>
              <Badge variant="outline" className={statusStyle[b.status]}>
                {statusLabel[b.status]}
              </Badge>
            </div>
            <p className="num mt-3 text-xl font-bold">{brl(b.amount)}</p>
            <p className="num mt-2 rounded-md bg-secondary/50 px-3 py-2 text-xs break-all">
              {b.digitable}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  navigator.clipboard?.writeText(b.digitable.replace(/\D/g, ""));
                  toast.success("Linha digitável copiada");
                }}
              >
                <Copy className="size-3.5" /> Copiar linha
              </Button>
              <Button size="sm" variant="outline">
                <Download className="size-3.5" /> {b.file}
              </Button>
              <AvisarCliente
                clientId={b.clientId}
                item={{
                  clientName: clients.find((c) => c.id === b.clientId)?.name ?? "cliente",
                  title: `boleto ${b.payee}`,
                  amount: b.amount,
                  due: b.due,
                  digitable: b.digitable,
                  docName: b.file,
                }}
                label="Avisar"
              />
            </div>
          </article>
        ))}
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum boleto neste filtro.</p>
        ) : null}
      </div>
    </AppShell>
  );
}