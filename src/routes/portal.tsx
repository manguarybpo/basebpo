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

  const [pendingApprovals, setPendingApprovals] = useState([
    {
      id: "ap-1",
      title: "Guia/tributo — BRK AMBIENTAL",
      due: "2026-08-21",
      amount: 263.97,
      category: "Água & Esgoto",
      doc: "fatura BRK 8-2026.pdf",
      approved: false,
    },
    {
      id: "ap-2",
      title: "Guia/tributo — Energisa Tocantins",
      due: "2026-08-26",
      amount: 378.37,
      category: "Energia Elétrica",
      doc: "fatura_energisa_08_2026.pdf",
      approved: false,
    },
  ]);

  const handleApprove = (id: string) => {
    setPendingApprovals((prev) => prev.map((item) => (item.id === id ? { ...item, approved: true } : item)));
    toast.success("Pagamento autorizado com sucesso pelo cliente!");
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
            Aqui você pode autorizar pagamentos preparados pelo seu operador, visualizar notas fiscais e baixar seus
            fechamentos mensais em PDF.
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
              {pendingApprovals.filter((a) => !a.approved).length} pendentes
            </Badge>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {pendingApprovals.map((item) => (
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
                    <Paperclip className="size-3 text-primary" /> {item.doc}
                  </span>
                  {item.approved ? (
                    <Badge className="bg-emerald-500/15 text-emerald-600 border border-emerald-500/30 text-xs gap-1">
                      <CheckCircle2 className="size-3" /> Aprovado
                    </Badge>
                  ) : (
                    <Button
                      size="sm"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-8 text-xs"
                      onClick={() => handleApprove(item.id)}
                    >
                      <Check className="size-3.5 mr-1" /> Autorizar Pagamento
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* RELATÓRIOS MENSAIS PARA DOWNLOAD */}
        <div className="panel p-5 space-y-3">
          <h3 className="text-sm font-bold text-foreground">Relatórios Mensais Disponíveis para Download</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border p-3.5 flex items-center justify-between text-xs bg-card">
              <div>
                <p className="font-bold text-foreground">Fechamento Mensal BPO — Julho/2026</p>
                <p className="text-muted-foreground">PDF Consolidado · DRE & Conciliação</p>
              </div>
              <Button size="sm" variant="outline" onClick={() => toast.success("Download iniciado!")}>
                <Download className="size-3.5" />
              </Button>
            </div>
            <div className="rounded-lg border border-border p-3.5 flex items-center justify-between text-xs bg-card">
              <div>
                <p className="font-bold text-foreground">Posição de Patrimônio & Imóveis</p>
                <p className="text-muted-foreground">Extrato de Despesas de Imóveis</p>
              </div>
              <Button size="sm" variant="outline" onClick={() => toast.success("Download iniciado!")}>
                <Download className="size-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
