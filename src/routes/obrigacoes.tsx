import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { ClipboardList, Paperclip, Check, Eye } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { ClientScopeNote } from "@/components/ClientScopeNote";
import { useActiveClient } from "@/context/client-context";
import { useSession } from "@/context/session-context";
import { useOperacoes } from "@/context/operacoes-context";
import { brl, dateBR } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/obrigacoes")({
  head: () => ({
    meta: [
      { title: "Obrigações financeiras — BPO Flow" },
      { name: "description", content: "Painel compartilhado entre BPO e cliente com tributos, folha e fornecedores a pagar, com boletos e notas fiscais anexados." },
      { property: "og:title", content: "Obrigações financeiras — BPO Flow" },
      { property: "og:description", content: "Aprove, anexe boletos e NFs e acompanhe o que vence em cada competência." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ObrigacoesPage,
});

const statusStyle: Record<string, string> = {
  pendente: "border-warning/30 bg-warning/10 text-warning",
  aprovado: "border-info/30 bg-info/10 text-info",
  pago: "border-success/30 bg-success/10 text-success",
  atrasado: "border-destructive/30 bg-destructive/10 text-destructive",
};

function ObrigacoesPage() {
  const { scopedClientIds, clients, scope } = useActiveClient();
  const { user } = useSession();
  const { obligations, attachDoc, setObligationStatus } = useOperacoes();
  const [tab, setTab] = useState("todas");
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const isClient = user.role === "cliente";

  const rows = obligations
    .filter((o) => scopedClientIds.includes(o.clientId))
    .filter((o) => (isClient ? o.visibleToClient : true))
    .filter((o) => (tab === "todas" ? true : o.status === tab));

  const total = rows.filter((o) => o.status !== "pago").reduce((s, o) => s + o.amount, 0);

  return (
    <AppShell
      title="Obrigações financeiras"
      subtitle={
        isClient
          ? "Acompanhe o que o BPO preparou para pagamento e os documentos anexados"
          : "Prepare, aprove e compartilhe as obrigações com o cliente"
      }
      actions={
        <Badge variant="outline" className="gap-1 border-primary/40 text-primary">
          <ClipboardList className="size-3" /> {brl(total)} em aberto
        </Badge>
      }
    >
      <ClientScopeNote />
      <Tabs value={tab} onValueChange={setTab} className="mb-4">
        <TabsList>
          <TabsTrigger value="todas">Todas</TabsTrigger>
          <TabsTrigger value="pendente">Pendentes</TabsTrigger>
          <TabsTrigger value="aprovado">Aprovadas</TabsTrigger>
          <TabsTrigger value="atrasado">Atrasadas</TabsTrigger>
          <TabsTrigger value="pago">Pagas</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="grid gap-3 lg:grid-cols-2">
        {rows.map((o) => (
          <article key={o.id} className="panel p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-medium">{o.title}</p>
                <p className="text-xs text-muted-foreground">
                  {o.category} · comp. {o.competence} · vence {dateBR(o.due)}
                  {scope === "todos"
                    ? ` · ${clients.find((c) => c.id === o.clientId)?.name ?? ""}`
                    : ""}
                </p>
              </div>
              <Badge variant="outline" className={statusStyle[o.status]}>
                {o.status}
              </Badge>
            </div>
            <p className="num mt-3 text-xl font-bold">{brl(o.amount)}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Responsável: {o.responsible} ·{" "}
              {o.visibleToClient ? (
                <span className="inline-flex items-center gap-1 text-info">
                  <Eye className="size-3" /> visível ao cliente
                </span>
              ) : (
                "interno do BPO"
              )}
            </p>

            <ul className="mt-3 space-y-1">
              {o.docs.map((d) => (
                <li
                  key={d.name}
                  className="flex items-center gap-2 rounded-md bg-secondary/40 px-3 py-1.5 text-xs"
                >
                  <Paperclip className="size-3 text-primary" />
                  <span className="flex-1 truncate">{d.name}</span>
                  <Badge variant="outline" className="text-muted-foreground uppercase">
                    {d.kind}
                  </Badge>
                </li>
              ))}
              {o.docs.length === 0 ? (
                <li className="rounded-md border border-dashed border-border px-3 py-2 text-xs text-muted-foreground">
                  Nenhum boleto ou NF anexado
                </li>
              ) : null}
            </ul>

            <div className="mt-3 flex flex-wrap gap-2">
              <input
                ref={(el) => {
                  fileRefs.current[o.id] = el;
                }}
                type="file"
                accept=".pdf,.xml,image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const kind = /nf|nota/i.test(f.name)
                    ? "nf"
                    : /boleto/i.test(f.name)
                      ? "boleto"
                      : "outro";
                  attachDoc(o.id, { name: f.name, kind });
                  toast.success(`${f.name} anexado à obrigação`);
                  e.target.value = "";
                }}
              />
              <Button
                size="sm"
                variant="secondary"
                onClick={() => fileRefs.current[o.id]?.click()}
              >
                <Paperclip className="size-3.5" /> Anexar boleto/NF
              </Button>
              {!isClient && o.status !== "pago" ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setObligationStatus(o.id, o.status === "aprovado" ? "pago" : "aprovado");
                    toast.success(o.status === "aprovado" ? "Baixa registrada" : "Obrigação aprovada");
                  }}
                >
                  <Check className="size-3.5" />
                  {o.status === "aprovado" ? "Marcar como paga" : "Aprovar"}
                </Button>
              ) : null}
            </div>
          </article>
        ))}
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma obrigação neste filtro.</p>
        ) : null}
      </div>
    </AppShell>
  );
}