import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AlertTriangle, Barcode, CalendarClock, Copy, Download, FileText, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { ClientScopeNote } from "@/components/ClientScopeNote";
import { useActiveClient } from "@/context/client-context";
import { useOperacoes } from "@/context/operacoes-context";
import { boletos, nfes } from "@/lib/operacoes";
import { brl, dateBR } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/portal")({
  head: () => ({
    meta: [
      { title: "Portal do cliente — BPO Flow" },
      { name: "description", content: "Área do cliente para acompanhar prazos de pagamento, baixar boletos com linha digitável e salvar notas fiscais emitidas e recebidas." },
      { property: "og:title", content: "Portal do cliente — BPO Flow" },
      { property: "og:description", content: "Prazos, boletos e notas fiscais do seu negócio em um só lugar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PortalPage,
});

const hoje = () => new Date().toISOString().slice(0, 10);

function baixar(nome: string, conteudo: string) {
  const blob = new Blob([conteudo], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome.replace(/\.pdf$/i, "") + ".txt";
  a.click();
  URL.revokeObjectURL(url);
  toast.success(`Download iniciado: ${nome}`);
}

function PortalPage() {
  const { scopedClientIds, clients, scope } = useActiveClient();
  const { obligations } = useOperacoes();
  const [tab, setTab] = useState("prazos");

  const nome = (id: string) => clients.find((c) => c.id === id)?.name ?? id;

  const prazos = useMemo(
    () =>
      obligations
        .filter((o) => scopedClientIds.includes(o.clientId) && o.visibleToClient && o.status !== "pago")
        .sort((a, b) => a.due.localeCompare(b.due)),
    [obligations, scopedClientIds],
  );

  const meusBoletos = boletos.filter((b) => scopedClientIds.includes(b.clientId));
  const minhasNfs = nfes.filter((n) => scopedClientIds.includes(n.clientId));

  const atrasados = prazos.filter((o) => o.due < hoje());
  const aberto = prazos.reduce((s, o) => s + o.amount, 0);

  return (
    <AppShell
      title="Portal do cliente"
      subtitle="Acompanhe seus prazos e baixe boletos e notas fiscais"
      actions={
        <Badge variant="outline" className="gap-1 border-primary/40 text-primary">
          <ShieldCheck className="size-3" /> Acesso do cliente
        </Badge>
      }
    >
      <ClientScopeNote />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Card icon={<CalendarClock className="size-4 text-primary" />} label="Compromissos em aberto" value={String(prazos.length)} hint={brl(aberto)} />
        <Card icon={<AlertTriangle className="size-4 text-destructive" />} label="Em atraso" value={String(atrasados.length)} hint={brl(atrasados.reduce((s, o) => s + o.amount, 0))} />
        <Card icon={<FileText className="size-4 text-info" />} label="Documentos disponíveis" value={String(meusBoletos.length + minhasNfs.length)} hint={`${meusBoletos.length} boletos · ${minhasNfs.length} notas`} />
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="prazos">Prazos</TabsTrigger>
          <TabsTrigger value="boletos">Boletos</TabsTrigger>
          <TabsTrigger value="notas">Notas fiscais</TabsTrigger>
        </TabsList>

        <TabsContent value="prazos" className="mt-4 space-y-2">
          {prazos.map((o) => {
            const atrasado = o.due < hoje();
            return (
              <article
                key={o.id}
                className={`panel flex flex-wrap items-center justify-between gap-3 p-4 ${atrasado ? "border-destructive/30" : ""}`}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{o.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {o.category} · competência {o.competence} · {atrasado ? "venceu" : "vence"} {dateBR(o.due)}
                    {scope === "todos" ? ` · ${nome(o.clientId)}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`num text-sm font-semibold ${atrasado ? "text-destructive" : ""}`}>{brl(o.amount)}</span>
                  {o.docs.length > 0 ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        baixar(
                          o.docs[0]!.name,
                          `${o.title}\nVencimento: ${dateBR(o.due)}\nValor: ${brl(o.amount)}\nDocumento: ${o.docs[0]!.name}`,
                        )
                      }
                    >
                      <Download className="size-3.5" /> Documento
                    </Button>
                  ) : null}
                </div>
              </article>
            );
          })}
          {prazos.length === 0 ? <Empty text="Nenhum prazo em aberto no momento." /> : null}
        </TabsContent>

        <TabsContent value="boletos" className="mt-4 grid gap-3 lg:grid-cols-2">
          {meusBoletos.map((b) => (
            <article key={b.id} className="panel p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-medium">{b.payee}</p>
                  <p className="text-xs text-muted-foreground">
                    {b.bank} · vence {dateBR(b.due)}
                    {scope === "todos" ? ` · ${nome(b.clientId)}` : ""}
                  </p>
                </div>
                <Badge variant="outline" className="text-[10px]">
                  <Barcode className="mr-1 size-3" /> {b.status.replace("_", " ")}
                </Badge>
              </div>
              <p className="num mt-2 text-lg font-bold">{brl(b.amount)}</p>
              <p className="num mt-2 rounded-md bg-secondary/50 px-3 py-2 text-xs break-all">{b.digitable}</p>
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
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    baixar(
                      b.file,
                      `Boleto ${b.payee}\nBanco: ${b.bank}\nVencimento: ${dateBR(b.due)}\nValor: ${brl(b.amount)}\nLinha digitável: ${b.digitable}`,
                    )
                  }
                >
                  <Download className="size-3.5" /> Baixar boleto
                </Button>
              </div>
            </article>
          ))}
          {meusBoletos.length === 0 ? <Empty text="Nenhum boleto disponível." /> : null}
        </TabsContent>

        <TabsContent value="notas" className="mt-4 space-y-2">
          {minhasNfs.map((n) => (
            <article key={n.id} className="panel flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {n.model} {n.number} · {n.partner}
                </p>
                <p className="text-xs text-muted-foreground">
                  {n.kind === "entrada" ? "Entrada" : "Saída"} · emitida {dateBR(n.issued)} · {n.status}
                  {scope === "todos" ? ` · ${nome(n.clientId)}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="num text-sm font-semibold">{brl(n.amount)}</span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    baixar(
                      n.file,
                      `${n.model} ${n.number}\nParceiro: ${n.partner}\nEmissão: ${dateBR(n.issued)}\nValor: ${brl(n.amount)}\nImpostos: ${brl(n.tax)}`,
                    )
                  }
                >
                  <Download className="size-3.5" /> Baixar NF
                </Button>
              </div>
            </article>
          ))}
          {minhasNfs.length === 0 ? <Empty text="Nenhuma nota fiscal disponível." /> : null}
        </TabsContent>
      </Tabs>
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
    <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
      {text}
    </p>
  );
}
