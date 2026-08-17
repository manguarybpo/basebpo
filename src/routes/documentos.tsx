import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Bot, FileUp, Landmark, Loader2, Send, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { ClientScopeNote } from "@/components/ClientScopeNote";
import { useActiveClient } from "@/context/client-context";
import { useOperacoes } from "@/context/operacoes-context";
import { useSession } from "@/context/session-context";
import { useAuth } from "@/context/auth-context";
import { fetchDocs, insertDoc, markDocSent, type StoredDoc } from "@/lib/remote";
import { analisarDocumento, lerExtratoOfx, lerExtratoPdf } from "@/lib/documentos.functions";
import type { DocumentoIA, ExtratoIA } from "@/lib/documentos.functions";
import { brl, dateBR } from "@/lib/format";
import type { Obligation } from "@/lib/operacoes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/documentos")({
  head: () => ({
    meta: [
      { title: "IA de documentos e extratos — BPO Flow" },
      { name: "description", content: "Envie boletos, notas fiscais, guias e extratos em PDF ou OFX: a IA lê os dados, classifica e cria a obrigação no prazo certo." },
      { property: "og:title", content: "IA de documentos e extratos — BPO Flow" },
      { property: "og:description", content: "Leitura automática de boletos, NFs e extratos bancários (PDF/OFX)." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DocumentosPage,
});

type Analise = StoredDoc;

const tipoLabel: Record<string, string> = {
  boleto: "Boleto",
  nf: "Nota fiscal",
  guia: "Guia/tributo",
  contrato: "Contrato",
  recibo: "Recibo",
  outro: "Outro documento",
};

const categorias: Obligation["category"][] = ["Tributo", "Folha", "Fornecedor", "Financiamento", "Taxa"];

function toDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Não foi possível ler o arquivo."));
    reader.readAsDataURL(file);
  });
}

function DocumentosPage() {
  const { client } = useActiveClient();
  const { user } = useSession();
  const { user: authUser } = useAuth();
  const { addObligation } = useOperacoes();
  const analisar = useServerFn(analisarDocumento);
  const lerPdf = useServerFn(lerExtratoPdf);
  const lerOfx = useServerFn(lerExtratoOfx);

  const docRef = useRef<HTMLInputElement>(null);
  const extRef = useRef<HTMLInputElement>(null);
  const [docsBusy, setDocsBusy] = useState(false);
  const [extBusy, setExtBusy] = useState(false);
  const [analises, setAnalises] = useState<Analise[]>([]);
  const [extrato, setExtrato] = useState<(ExtratoIA & { arquivo: string }) | null>(null);

  // documentos ficam salvos no banco de dados, por cliente
  useEffect(() => {
    let active = true;
    void fetchDocs(client.id)
      .then((rows) => {
        if (active) setAnalises(rows);
      })
      .catch(() => setAnalises([]));
    return () => {
      active = false;
    };
  }, [client.id]);

  const handleDocs = async (files: FileList | null) => {
    if (!files?.length) return;
    setDocsBusy(true);
    for (const file of Array.from(files)) {
      try {
        const dataUrl = await toDataUrl(file);
        const out = await analisar({ data: { name: file.name, mime: file.type || "application/pdf", dataUrl } });
        const saved = await salvarDoc(out, file.name);
        setAnalises((prev) => [saved, ...prev]);
        toast.success(`${file.name} lido pela IA e salvo`);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Falha ao analisar o documento.");
      }
    }
    setDocsBusy(false);
  };

  const salvarDoc = async (out: DocumentoIA, arquivo: string): Promise<Analise> => {
    const base = {
      arquivo,
      tipo: out.tipo,
      emissor: out.emissor,
      documento: out.documento,
      valor: out.valor,
      vencimento: /^\d{4}-\d{2}-\d{2}$/.test(out.vencimento) ? out.vencimento : "",
      competencia: out.competencia,
      categoria: out.categoria,
      linhaDigitavel: out.linhaDigitavel,
      resumo: out.resumo,
      confianca: out.confianca,
    };
    if (!authUser) return { ...base, id: `tmp-${Date.now()}`, clientId: client.id, enviado: false };
    return insertDoc(client.id, authUser.id, base);
  };

  const handleExtrato = async (file: File | undefined) => {
    if (!file) return;
    setExtBusy(true);
    try {
      const ofx = /\.ofx$/i.test(file.name);
      const out = ofx
        ? await lerOfx({ data: { name: file.name, text: await file.text() } })
        : await lerPdf({
            data: { name: file.name, mime: file.type || "application/pdf", dataUrl: await toDataUrl(file) },
          });
      setExtrato({ ...out, arquivo: file.name });
      toast.success(`${out.transacoes.length} transações lidas de ${file.name}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao ler o extrato.");
    }
    setExtBusy(false);
  };

  const encaminhar = (a: Analise) => {
    const categoria = (categorias.find((c) => c === a.categoria) ?? "Fornecedor") as Obligation["category"];
    const due = /^\d{4}-\d{2}-\d{2}$/.test(a.vencimento)
      ? a.vencimento
      : new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);
    const atrasado = due < new Date().toISOString().slice(0, 10);
    addObligation({
      clientId: client.id,
      title: a.emissor ? `${tipoLabel[a.tipo] ?? "Documento"} — ${a.emissor}` : a.arquivo,
      category: categoria,
      competence: a.competencia || due.slice(5, 7) + "/" + due.slice(0, 4),
      due,
      amount: a.valor,
      status: atrasado ? "atrasado" : "pendente",
      responsible: user.name,
      visibleToClient: true,
      docs: [{ name: a.arquivo, kind: a.tipo === "nf" ? "nf" : a.tipo === "guia" ? "guia" : a.tipo === "boleto" ? "boleto" : "outro" }],
    });
    setAnalises((prev) => prev.map((p) => (p.id === a.id ? { ...p, enviado: true } : p)));
    void markDocSent(a.id).catch(() => undefined);
    toast.success(`Enviado para Obrigações com vencimento em ${dateBR(due)}`);
  };

  return (
    <AppShell
      title="IA de documentos"
      subtitle="Leitura automática de boletos, notas fiscais, guias e extratos bancários"
      actions={
        <Badge variant="outline" className="gap-1 border-primary/40 text-primary">
          <Sparkles className="size-3" /> IA ativa
        </Badge>
      }
    >
      <ClientScopeNote />
      <Tabs defaultValue="docs">
        <TabsList className="mb-4">
          <TabsTrigger value="docs">Boletos, NFs e guias</TabsTrigger>
          <TabsTrigger value="extrato">Extratos (PDF/OFX)</TabsTrigger>
        </TabsList>

        <TabsContent value="docs" className="space-y-4">
          <div className="panel flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <p className="font-medium">Enviar documentos do cliente {client.name}</p>
              <p className="text-xs text-muted-foreground">
                PDF, XML ou foto. A IA identifica o tipo, o valor, o vencimento e sugere a categoria.
              </p>
            </div>
            <input
              ref={docRef}
              type="file"
              multiple
              accept=".pdf,.xml,image/*"
              className="hidden"
              onChange={(e) => {
                void handleDocs(e.target.files);
                e.target.value = "";
              }}
            />
            <Button onClick={() => docRef.current?.click()} disabled={docsBusy}>
              {docsBusy ? <Loader2 className="size-4 animate-spin" /> : <FileUp className="size-4" />}
              Analisar documentos
            </Button>
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            {analises.map((a, i) => (
              <article key={`${a.arquivo}-${i}`} className="panel p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{a.emissor || a.arquivo}</p>
                    <p className="text-xs text-muted-foreground">
                      {tipoLabel[a.tipo] ?? a.tipo} · {a.arquivo}
                      {a.documento ? ` · doc ${a.documento}` : ""}
                    </p>
                  </div>
                  <Badge variant="outline" className="gap-1 border-info/30 bg-info/10 text-info">
                    <Bot className="size-3" /> {Math.round((a.confianca || 0) * 100)}% confiança
                  </Badge>
                </div>
                <p className="num mt-3 text-xl font-bold">{brl(a.valor)}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Vencimento: {a.vencimento ? dateBR(a.vencimento) : "não identificado"}
                  {a.competencia ? ` · comp. ${a.competencia}` : ""} · categoria sugerida: {a.categoria}
                </p>
                {a.linhaDigitavel ? (
                  <p className="num mt-2 rounded-md bg-secondary/50 px-3 py-2 text-xs break-all">
                    {a.linhaDigitavel}
                  </p>
                ) : null}
                {a.resumo ? <p className="mt-2 text-xs text-muted-foreground">{a.resumo}</p> : null}
                <Button
                  size="sm"
                  className="mt-3"
                  variant={a.enviado ? "secondary" : "default"}
                  disabled={a.enviado}
                  onClick={() => encaminhar(a, i)}
                >
                  <Send className="size-3.5" />
                  {a.enviado ? "Já encaminhado" : "Encaminhar para Obrigações"}
                </Button>
              </article>
            ))}
            {analises.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum documento analisado ainda nesta sessão.
              </p>
            ) : null}
          </div>
        </TabsContent>

        <TabsContent value="extrato" className="space-y-4">
          <div className="panel flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <p className="font-medium">Extrato bancário</p>
              <p className="text-xs text-muted-foreground">
                Arquivos .ofx são lidos direto; extratos em PDF são interpretados pela IA.
              </p>
            </div>
            <input
              ref={extRef}
              type="file"
              accept=".ofx,.qfx,.pdf,.csv"
              className="hidden"
              onChange={(e) => {
                void handleExtrato(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <Button onClick={() => extRef.current?.click()} disabled={extBusy}>
              {extBusy ? <Loader2 className="size-4 animate-spin" /> : <Landmark className="size-4" />}
              Importar extrato
            </Button>
          </div>

          {extrato ? (
            <div className="panel overflow-x-auto p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">
                  {extrato.banco || "Banco"} {extrato.conta ? `· conta ${extrato.conta}` : ""}
                </p>
                <p className="text-xs text-muted-foreground">
                  {extrato.arquivo} · {extrato.transacoes.length} transações
                  {extrato.saldo ? ` · saldo ${brl(extrato.saldo)}` : ""}
                </p>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground uppercase">
                    <th className="py-2">Data</th>
                    <th>Descrição</th>
                    <th className="text-right">Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {extrato.transacoes.map((t, i) => (
                    <tr key={`${t.documento}-${i}`} className="border-b border-border/60">
                      <td className="py-2 whitespace-nowrap">{t.data ? dateBR(t.data) : "—"}</td>
                      <td className="pr-3">{t.descricao}</td>
                      <td className={`num text-right ${t.valor < 0 ? "text-destructive" : "text-success"}`}>
                        {brl(t.valor)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhum extrato importado nesta sessão.</p>
          )}
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}
