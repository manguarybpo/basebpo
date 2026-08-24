import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Check,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileCheck2,
  FileText,
  Lock,
  MessageCircle,
  Paperclip,
  Receipt,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { useActiveClient } from "@/context/client-context";
import { useOperacoes } from "@/context/operacoes-context";
import { brl, dateBR } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/portal")({
  head: () => ({
    meta: [
      { title: "Portal de Transparência do Cliente — BPO Flow" },
      {
        name: "description",
        content: "Aprovação de pagamentos, download de relatórios e faturas pelo cliente.",
      },
    ],
  }),
  component: PortalPage,
});

export function PortalPage() {
  const { client } = useActiveClient();
  const { obligations } = useOperacoes();
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const { approveObligationAsClient } = useOperacoes();

  // Contas reais deste cliente, marcadas como visíveis a ele e ainda não pagas
  const visibleItems = obligations
    .filter((o) => o.clientId === client.id && o.visibleToClient && o.status !== "pago")
    .sort((a, b) => a.due.localeCompare(b.due));

  const pendingCount = visibleItems.filter((o) => !o.clientApprovedAt).length;

  const handleApprove = async (id: string, title: string) => {
    setApprovingId(id);
    try {
      await approveObligationAsClient(id);
      toast.success(`"${title}" autorizado com sucesso!`);
    } catch {
      toast.error("Não foi possível registrar a autorização agora. Tente novamente em instantes.");
    } finally {
      setApprovingId(null);
    }
  };

  return (
    <AppShell title="Portal do Cliente" subtitle={`Área de transparência e aprovação rápida para ${client.name}`}>
      <div className="space-y-6">
        {/* CARD DE BOAS-VINDAS */}
        <div className="panel p-6 border-l-4 border-primary bg-gradient-to-r from-primary/10 via-card to-card space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
            <ShieldCheck className="size-4" /> BPO Financeiro Ativo
          </span>
          <h2 className="text-lg font-bold text-foreground">Olá, {client.name}!</h2>
          <p className="text-xs text-muted-foreground max-w-xl leading-relaxed">
            Aqui você pode autorizar pagamentos preparados pelo seu operador e acompanhar o que está pendente.
          </p>
        </div>

        {/* CONTAS AGUARDANDO AUTORIZAÇÃO */}
        <div className="panel p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Clock className="size-4 text-amber-500" /> Contas Aguardando sua Autorização
              </h3>
              <p className="text-xs text-muted-foreground">
                Confira os valores e aprove para o operador agendar o pagamento
              </p>
            </div>
            <Badge variant="outline" className="text-xs text-amber-600 border-amber-500/30">
              {pendingCount} pendentes
            </Badge>
          </div>

          {visibleItems.length === 0 ? (
            <div className="py-10 text-center text-xs text-muted-foreground space-y-2">
              <CheckCircle2 className="mx-auto size-8 text-emerald-500/60" />
              <p className="font-semibold text-foreground text-sm">Nada pendente no momento.</p>
              <p>Assim que o operador preparar uma conta para você, ela aparece aqui.</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {visibleItems.map((item) => {
                const doc = item.docs?.[0];
                const isApproved = Boolean(item.clientApprovedAt);
                const isBusy = approvingId === item.id;

                return (
                  <div key={item.id} className="rounded-xl border border-border p-4 bg-secondary/20 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-sm text-foreground">{item.title}</h4>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {item.category} · vence {dateBR(item.due)}
                        </p>
                      </div>
                      <span className="num font-bold text-base text-foreground">{brl(item.amount)}</span>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-border/60 text-xs">
                      <span className="flex items-center gap-1.5 text-muted-foreground truncate">
                        <Paperclip className="size-3 text-primary" /> {doc?.name || "sem anexo"}
                      </span>
                      {isApproved ? (
                        <Badge className="bg-emerald-500/15 text-emerald-600 border border-emerald-500/30 text-xs gap-1">
                          <CheckCircle2 className="size-3" /> Aprovado
                        </Badge>
                      ) : (
                        <Button
                          size="sm"
                          disabled={isBusy}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-8 text-xs"
                          onClick={() => void handleApprove(item.id, item.title)}
                        >
                          <Check className="size-3.5 mr-1" /> {isBusy ? "Autorizando..." : "Autorizar Pagamento"}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* RELATÓRIOS MENSAIS — AINDA NÃO DISPONÍVEL */}
        <div className="panel p-5 space-y-3">
          <h3 className="text-sm font-bold text-foreground">Relatórios Mensais</h3>
          <div className="rounded-lg border border-dashed border-border p-4 text-xs text-muted-foreground bg-secondary/20">
            A exportação de fechamento mensal em PDF ainda está em construção. Por enquanto, os dados de DRE e
            Conciliação já são reais dentro da plataforma — assim que o gerador de PDF estiver pronto, o download
            aparece aqui.
          </div>
        </div>
      </div>
    </AppShell>
  );
}
