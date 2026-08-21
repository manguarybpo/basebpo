import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CalendarClock, FileWarning, GaugeCircle, Send } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { AvisarCliente } from "@/components/AvisarCliente";
import { ClientScopeNote } from "@/components/ClientScopeNote";
import { useActiveClient } from "@/context/client-context";
import { useSession } from "@/context/session-context";
import { useOperacoes } from "@/context/operacoes-context";
import { fetchDocsForClients, markDocSent, type StoredDoc } from "@/lib/remote";
import type { Obligation } from "@/lib/operacoes";
import { brl, dateBR } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/painel")({
  head: () => ({
    meta: [
      { title: "Painel do operador — BPO Flow" },
      { name: "description", content: "Visão do operador BPO com obrigações em atraso, vencimentos dos próximos dias e documentos analisados que ainda não foram encaminhados." },
      { property: "og:title", content: "Painel do operador — BPO Flow" },
      { property: "og:description", content: "Atrasos, vencimentos e documentos pendentes de encaminhamento em um só lugar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PainelPage,
});

const hoje = () => new Date().toISOString().slice(0, 10);
const addDays = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

const categorias: Obligation["category"][] = ["Tributo", "Folha", "Fornecedor", "Financiamento", "Taxa"];

function PainelPage() {
  const { scopedClientIds, clients } = useActiveClient();
  const { user } = useSession();
  const { obligations, addObligation } = useOperacoes();
  const [docs, setDocs] = useState<StoredDoc[]>([]);
  const [loading, setLoading] = useState(true);

  const key = scopedClientIds.join(",");
  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetchDocsForClients(scopedClientIds)
      .then((d) => alive && setDocs(d))
      .catch(() => alive && setDocs([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const nome = (id: string) => clients.find((c) => c.id === id)?.name ?? id;

  const escopo = useMemo(
    () => obligations.filter((o) => scopedClientIds.includes(o.clientId)),
    [obligations, key],
  );

  const atrasadas = escopo
    .filter((o) => o.status !== "pago" && (o.status === "atrasado" || o.due < hoje()))
    .sort((a, b) => a.due.localeCompare(b.due));

  const limite = addDays(7);
  const vencendo = escopo
    .filter((o) => o.status !== "pago" && o.due >= hoje() && o.due <= limite)
    .sort((a, b) => a.due.localeCompare(b.due));

  const pendentes = docs.filter((d) => !d.enviado);

  const encaminhar = (d: StoredDoc) => {
    const categoria = (categorias.find((c) => c === d.categoria) ?? "Fornecedor") as Obligation["category"];
    const due = /^\d{4}-\d{2}-\d{2}$/.test(d.vencimento) ? d.vencimento : addDays(5);
    addObligation({
      clientId: d.clientId,
      title: d.emissor ? `${d.tipo} — ${d.emissor}` : d.arquivo,
      category: categoria,
      competence: d.competencia || `${due.slice(5, 7)}/${due.slice(0, 4)}`,
      due,
      amount: d.valor,
      status: due < hoje() ? "atrasado" : "pendente",
      responsible: user.name,
      visibleToClient: true,
      docs: [{ name: d.arquivo, kind: d.tipo === "nf" ? "nf" : d.tipo === "guia" ? "guia" : d.tipo === "boleto" ? "boleto" : "outro" }],
    });
    setDocs((prev) => prev.map((p) => (p.id === d.id ? { ...p, enviado: true } : p)));
    void markDocSent(d.id).catch(() => undefined);
    toast.success(`Encaminhado para Obrigações · vence ${dateBR(due)}`);
  };

  const soma = (list: Obligation[]) => list.reduce((s, o) => s + o.amount, 0);

  return (
    <AppShell
      title="Painel do operador"
      subtitle="O que precisa da sua ação hoje: atrasos, vencimentos e documentos parados"
      actions={
        <Badge variant="outline" className="gap-1 border-primary/40 text-primary">
          <GaugeCircle className="size-3" /> {atrasadas.length + vencendo.length + pendentes.length} pendências
        </Badge>
      }
    >
      <ClientScopeNote />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Card
          icon={<AlertTriangle className="size-4 text-destructive" />}
          label="Obrigações em atraso"
          value={String(atrasadas.length)}
          hint={brl(soma(atrasadas))}
        />
        <Card
          icon={<CalendarClock className="size-4 text-warning" />}
          label="Vencem em até 7 dias"
          value={String(vencendo.length)}
          hint={brl(soma(vencendo))}
        />
        <Card
          icon={<FileWarning className="size-4 text-info" />}
          label="Documentos não encaminhados"
          value={loading ? "…" : String(pendentes.length)}
          hint={loading ? "carregando" : brl(pendentes.reduce((s, d) => s + d.valor, 0))}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="panel p-5">
          <h2 className="mb-3 flex items-center gap-2 font-semibold">
            <AlertTriangle className="size-4 text-destructive" /> Em atraso
          </h2>
          <ul className="space-y-2">
            {atrasadas.map((o) => (
              <li key={o.id} className="rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">{o.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {nome(o.clientId)} · venceu {dateBR(o.due)} · {o.category}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="num text-sm font-semibold">{brl(o.amount)}</span>
                    <AvisarCliente
                      clientId={o.clientId}
                      item={{
                        clientName: nome(o.clientId),
                        title: o.title,
                        amount: o.amount,
                        due: o.due,
                      }}
                      label="Avisar"
                    />
                  </div>
                </div>
              </li>
            ))}
            {atrasadas.length === 0 ? <Empty text="Nenhuma obrigação em atraso." /> : null}
          </ul>
        </section>

        <section className="panel p-5">
          <h2 className="mb-3 flex items-center gap-2 font-semibold">
            <CalendarClock className="size-4 text-warning" /> Próximos vencimentos
          </h2>
          <ul className="space-y-2">
            {vencendo.map((o) => (
              <li key={o.id} className="rounded-lg border border-border bg-secondary/30 px-3 py-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">{o.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {nome(o.clientId)} · vence {dateBR(o.due)} · {o.status}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="num text-sm font-semibold">{brl(o.amount)}</span>
                    <AvisarCliente
                      clientId={o.clientId}
                      item={{
                        clientName: nome(o.clientId),
                        title: o.title,
                        amount: o.amount,
                        due: o.due,
                      }}
                      label="Avisar"
                    />
                  </div>
                </div>
              </li>
            ))}
            {vencendo.length === 0 ? <Empty text="Nada vencendo nos próximos 7 dias." /> : null}
          </ul>
        </section>

        <section className="panel p-5 lg:col-span-2">
          <h2 className="mb-3 flex items-center gap-2 font-semibold">
            <FileWarning className="size-4 text-info" /> Documentos analisados sem encaminhamento
          </h2>
          <ul className="space-y-2">
            {pendentes.map((d) => (
              <li
                key={d.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-secondary/30 px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{d.arquivo}</p>
                  <p className="text-xs text-muted-foreground">
                    {nome(d.clientId)} · {d.tipo} · {d.emissor || "emissor não identificado"} ·{" "}
                    {d.vencimento ? `vence ${dateBR(d.vencimento)}` : "sem vencimento"}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="num text-sm font-semibold">{brl(d.valor)}</span>
                  <AvisarCliente
                    clientId={d.clientId}
                    item={{
                      clientName: nome(d.clientId),
                      title: d.emissor ? `${d.tipo} — ${d.emissor}` : d.arquivo,
                      amount: d.valor,
                      due: /^\d{4}-\d{2}-\d{2}$/.test(d.vencimento) ? d.vencimento : addDays(5),
                      digitable: d.linhaDigitavel || undefined,
                      docName: d.arquivo,
                    }}
                    timing="documento"
                    label="Avisar"
                  />
                  <Button size="sm" onClick={() => encaminhar(d)}>
                    <Send className="size-3.5" /> Encaminhar
                  </Button>
                </div>
              </li>
            ))}
            {!loading && pendentes.length === 0 ? (
              <Empty text="Todos os documentos analisados já viraram obrigações." />
            ) : null}
            {loading ? <Empty text="Carregando documentos…" /> : null}
          </ul>
        </section>
      </div>
    </AppShell>
  );
}

function Card({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: string; hint: string }) {
  return (
    <div className="panel p-4">
      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        {icon} {label}
      </p>
      <p className="num mt-2 text-2xl font-bold">{value}</p>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <li className="rounded-lg border border-dashed border-border px-3 py-3 text-xs text-muted-foreground">
      {text}
    </li>
  );
}
