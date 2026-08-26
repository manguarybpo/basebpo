import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  FileSpreadsheet,
  Info,
  Leaf,
  Loader2,
  Lock,
  Mail,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  User,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useAuth } from "@/context/auth-context";
import { insertAccessRequest } from "@/lib/remote";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "BPO Flow — Cockpit Financeiro" },
      {
        name: "description",
        content:
          "Plataforma inteligente de BPO financeiro e gestão para PMEs e Agronegócio. Conciliação automática, DRE e fluxo de caixa.",
      },
      { property: "og:title", content: "BPO Flow — Cockpit Financeiro" },
      {
        property: "og:description",
        content: "Acesse o cockpit financeiro do seu escritório de BPO e clientes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>) => {
    const raw = typeof search['next'] === "string" ? search['next'] : "";
    // aceita apenas caminhos relativos da própria aplicação
    return { next: raw.startsWith("/") && !raw.startsWith("//") ? raw : "" };
  },
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { next } = Route.useSearch();
  const { session, loading } = useAuth();

  const goToDestination = () => {
    if (next) {
      window.location.href = next;
      return;
    }
    void navigate({ to: "/", replace: true });
  };
  const [tab, setTab] = useState("entrar");
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [requestSent, setRequestSent] = useState(false);

  useEffect(() => {
    if (!loading && session) goToDestination();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, session]);

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) {
      toast.error(
        error.message.includes("Email not confirmed")
          ? "Confirme seu e-mail antes de entrar."
          : "E-mail ou senha incorretos. Verifique os dados digitados.",
      );
      return;
    }
    toast.success("Acesso autenticado com sucesso!");
    goToDestination();
  };

  const handleRequestAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Informe seu nome completo.");
      return;
    }
    if (!email.trim()) {
      toast.error("Informe seu e-mail corporativo.");
      return;
    }
    setBusy(true);
    try {
      await insertAccessRequest(name.trim(), email.trim());
      setRequestSent(true);
      toast.success("Solicitação enviada para os administradores!");
    } catch (err) {
      console.error("[auth] insertAccessRequest falhou:", err);
      toast.error("Não foi possível enviar a solicitação — tente novamente.");
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: next ? `${window.location.origin}${next}` : window.location.origin,
    });
    if (result.error) {
      toast.error("Não foi possível conectar com a conta Google.");
      return;
    }
    if (result.redirected) return;
    goToDestination();
  };

  const forgot = async () => {
    if (!email.trim()) {
      toast.error("Digite seu e-mail no campo acima para redefinir a senha.");
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Link de redefinição enviado para seu e-mail.");
  };

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.15fr_1fr] bg-background">
      {/* SEÇÃO ESQUERDA: APRESENTAÇÃO CORPORATIVA / HERO */}
      <section className="relative hidden flex-col justify-between overflow-hidden bg-slate-950 p-12 lg:flex text-slate-100 border-r border-slate-800">
        {/* Glow de Fundo e Malha Sutil */}
        <div className="absolute -left-20 -top-20 size-96 rounded-full bg-emerald-500/15 blur-3xl pointer-events-none" />
        <div className="absolute right-0 bottom-0 size-96 rounded-full bg-emerald-700/10 blur-3xl pointer-events-none" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b15_1px,transparent_1px),linear-gradient(to_bottom,#1e293b15_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none" />

        {/* Topo / Marca */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20 font-bold">
              <Leaf className="size-5" />
            </span>
            <div>
              <p className="text-xl font-bold tracking-tight text-white font-display">BPO Flow</p>
              <p className="text-[11px] text-emerald-400 font-medium">Finanças Inteligentes & Agro</p>
            </div>
          </div>
          <Badge
            variant="outline"
            className="border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs px-3 py-1"
          >
            Acesso Restrito
          </Badge>
        </div>

        {/* Conteúdo Central e Mockup Visual */}
        <div className="relative z-10 my-auto py-8 max-w-lg space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-950/40 px-3 py-1 text-xs text-emerald-300 backdrop-blur-sm">
            <Sparkles className="size-3.5 text-emerald-400" />
            <span>Automação BPO com Inteligência Artificial</span>
          </div>

          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl font-display">
            O cockpit financeiro de alta precisão para o seu BPO.
          </h1>
          <p className="text-base text-slate-300 leading-relaxed">
            Conciliação bancária inteligente em 2 colunas, controle por safra e gleba, leitura de extratos e
            provisionamento automático indexado a commodities.
          </p>

          {/* CARD DE PRÉVIA FLUTUANTE (MOCKUP VISUAL) */}
          <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900/80 p-5 backdrop-blur-md shadow-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="size-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-semibold text-slate-200">Carteira Consolidada</span>
              </div>
              <span className="text-[11px] text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/50">
                98% Conciliado
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <p className="text-[11px] text-slate-400 uppercase tracking-wider">Saldo em Contas</p>
                <p className="text-xl font-bold text-white num">R$ 2.450.800</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400 uppercase tracking-wider">Cotação Base Soja</p>
                <p className="text-xl font-bold text-emerald-400 num">
                  R$ 132,40 <span className="text-xs font-normal text-slate-400">/sc</span>
                </p>
              </div>
            </div>
          </div>

          {/* Diferenciais */}
          <div className="grid grid-cols-2 gap-3 pt-2 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
              <span>Multi-banco (OFX/CSV/Paste)</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
              <span>Rateio de safra por hectare</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
              <span>DRE com drill-down interativo</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
              <span>Isolamento seguro por cliente</span>
            </div>
          </div>
        </div>

        {/* Rodapé Esquerdo */}
        <div className="relative z-10 flex items-center justify-between text-xs text-slate-400 border-t border-slate-800/80 pt-4">
          <p>Multinicho: Agronegócio, Comércio, Serviços e Saúde.</p>
          <div className="flex items-center gap-1 text-slate-400">
            <Shield className="size-3.5 text-emerald-500" />
            <span>Acesso Restrito por Convite</span>
          </div>
        </div>
      </section>

      {/* SEÇÃO DIREITA: CARD DE LOGIN E ACESSO RESTRITO */}
      <section className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6">
          {/* Header Mobile */}
          <div className="flex items-center gap-2 lg:hidden mb-6">
            <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <Leaf className="size-4" />
            </span>
            <span className="font-bold text-lg">BPO Flow</span>
          </div>

          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight font-display">Acesse sua conta</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Entre com as credenciais autorizadas pela administração.
            </p>
          </div>

          {/* Login Social com Google */}
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full gap-3 font-medium transition-all hover:bg-secondary/80 border-border"
            onClick={google}
          >
            <svg className="size-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            Continuar com Google
          </Button>

          <div className="relative flex items-center justify-center">
            <span className="w-full border-t border-border" />
            <span className="bg-background px-3 text-xs text-muted-foreground uppercase tracking-wider font-medium">
              ou com e-mail cadastrado
            </span>
          </div>

          <Tabs value={tab} onValueChange={setTab} className="space-y-4">
            <TabsList className="grid w-full grid-cols-2 p-1 bg-secondary/60">
              <TabsTrigger value="entrar" className="text-xs font-semibold">
                Entrar no Sistema
              </TabsTrigger>
              <TabsTrigger value="solicitar" className="text-xs font-semibold">
                Solicitar Acesso
              </TabsTrigger>
            </TabsList>

            <TabsContent value="entrar" className="space-y-4">
              <form className="space-y-4" onSubmit={signIn}>
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-xs font-medium">
                    E-mail corporativo
                  </Label>
                  <div className="relative">
                    <Mail className="absolute top-3 left-3 size-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      required
                      className="h-10 pl-9"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="voce@empresa.com.br"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="senha" className="text-xs font-medium">
                      Senha de acesso
                    </Label>
                    <button
                      type="button"
                      onClick={forgot}
                      className="text-xs text-emerald-600 hover:text-emerald-700 hover:underline font-medium"
                    >
                      Esqueceu a senha?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="absolute top-3 left-3 size-4 text-muted-foreground" />
                    <Input
                      id="senha"
                      type="password"
                      required
                      className="h-10 pl-9"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  className="h-10 w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-md shadow-emerald-600/20"
                  disabled={busy}
                >
                  {busy ? <Loader2 className="size-4 animate-spin mr-2" /> : null}
                  Entrar no Painel
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="solicitar" className="space-y-4">
              {requestSent ? (
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-800 dark:text-emerald-300 space-y-2">
                  <p className="font-semibold flex items-center gap-2">
                    <CheckCircle2 className="size-4 text-emerald-600" /> Solicitação Registrada
                  </p>
                  <p className="text-xs leading-relaxed">
                    Sua solicitação de acesso para <strong>{email}</strong> foi recebida. Um dos administradores fará a
                    liberação em breve.
                  </p>
                  <Button variant="outline" size="sm" className="w-full mt-2" onClick={() => setRequestSent(false)}>
                    Voltar
                  </Button>
                </div>
              ) : (
                <form className="space-y-3.5" onSubmit={handleRequestAccess}>
                  <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                    <ShieldAlert className="size-4 shrink-0 mt-0.5 text-amber-600" />
                    <span>
                      O cadastro nesta plataforma é <strong>exclusivo e restrito</strong>. Novos usuários devem ser
                      convidados ou aprovados pelos administradores da conta.
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="req-nome" className="text-xs font-medium">
                      Nome completo
                    </Label>
                    <div className="relative">
                      <User className="absolute top-3 left-3 size-4 text-muted-foreground" />
                      <Input
                        id="req-nome"
                        required
                        className="h-10 pl-9"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Seu nome"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="req-email" className="text-xs font-medium">
                      E-mail para liberação
                    </Label>
                    <div className="relative">
                      <Mail className="absolute top-3 left-3 size-4 text-muted-foreground" />
                      <Input
                        id="req-email"
                        type="email"
                        required
                        className="h-10 pl-9"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="voce@empresa.com.br"
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="h-10 w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold"
                    disabled={busy}
                  >
                    {busy ? <Loader2 className="size-4 animate-spin mr-2" /> : <UserPlus className="size-4 mr-2" />}
                    Solicitar Liberação de Acesso
                  </Button>
                </form>
              )}
            </TabsContent>
          </Tabs>

          <div className="border-t border-border pt-4 text-center">
            <p className="text-[11px] text-muted-foreground flex items-center justify-center gap-1.5">
              <ShieldCheck className="size-3.5 text-emerald-600" />
              Ambiente protegido com criptografia de 256 bits · Conforme com a LGPD
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
