import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Leaf, Loader2, Lock, Mail, ShieldCheck, Sparkles, User } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useAuth } from "@/context/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar — BPO Flow" },
      { name: "description", content: "Acesse o painel BPO Flow para gerenciar lançamentos, conciliação, obrigações e documentos dos seus clientes." },
      { property: "og:title", content: "Entrar — BPO Flow" },
      { property: "og:description", content: "Login seguro do painel de BPO financeiro multinicho." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { session, loading } = useAuth();
  const [tab, setTab] = useState("entrar");
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!loading && session) void navigate({ to: "/", replace: true });
  }, [loading, session, navigate]);

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) {
      toast.error(
        error.message.includes("Email not confirmed")
          ? "Confirme seu e-mail antes de entrar."
          : "E-mail ou senha inválidos.",
      );
      return;
    }
    toast.success("Bem-vindo de volta!");
    void navigate({ to: "/", replace: true });
  };

  const signUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) { toast.error("Use uma senha com pelo menos 8 caracteres."); return; }
    setBusy(true);
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: { full_name: name.trim() },
      },
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    setSent(true);
    toast.success("Enviamos um link de confirmação para o seu e-mail.");
  };

  const google = async () => {
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) { toast.error("Não foi possível entrar com o Google."); return; }
    if (result.redirected) return;
    void navigate({ to: "/", replace: true });
  };

  const forgot = async () => {
    if (!email.trim()) { toast.error("Informe o e-mail para receber o link."); return; }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) { toast.error(error.message); return; }
    toast.success("Link de redefinição enviado.");
  };

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-10 lg:flex">
        <div className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Leaf className="size-5" />
          </span>
          <p className="font-display text-lg font-bold text-sidebar-foreground">BPO Flow</p>
        </div>
        <div className="max-w-md">
          <h1 className="font-display text-4xl leading-tight font-bold text-sidebar-foreground">
            O cockpit financeiro do seu escritório de BPO.
          </h1>
          <p className="mt-4 text-sm text-muted-foreground">
            Conciliação inteligente, obrigações compartilhadas com o cliente e leitura automática de
            boletos, notas fiscais e extratos bancários por IA.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-sidebar-foreground">
            <li className="flex items-center gap-2">
              <Sparkles className="size-4 text-primary" /> IA lê boletos, NFs e extratos (PDF/OFX)
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-primary" /> Perfis Admin, Operador BPO e Cliente
            </li>
            <li className="flex items-center gap-2">
              <Lock className="size-4 text-primary" /> Dados isolados por cliente da carteira
            </li>
          </ul>
        </div>
        <p className="text-xs text-muted-foreground">Multinicho: agro, comércio, serviços, indústria e saúde.</p>
      </section>

      <section className="flex items-center justify-center px-5 py-12">
        <div className="panel w-full max-w-md p-7">
          <h2 className="font-display text-2xl font-bold">Acesse sua conta</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Entre para ver os dados financeiros dos seus clientes.
          </p>

          <Button variant="outline" className="mt-6 h-11 w-full" onClick={google}>
            Continuar com Google
          </Button>
          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" /> ou use seu e-mail{" "}
            <span className="h-px flex-1 bg-border" />
          </div>

          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="w-full">
              <TabsTrigger value="entrar" className="flex-1">Entrar</TabsTrigger>
              <TabsTrigger value="criar" className="flex-1">Criar conta</TabsTrigger>
            </TabsList>

            <TabsContent value="entrar">
              <form className="space-y-4 pt-4" onSubmit={signIn}>
                <div className="space-y-1.5">
                  <Label htmlFor="email">E-mail corporativo</Label>
                  <div className="relative">
                    <Mail className="absolute top-3.5 left-3 size-4 text-muted-foreground" />
                    <Input id="email" type="email" required className="h-11 pl-9" value={email}
                      onChange={(e) => setEmail(e.target.value)} placeholder="voce@empresa.com.br" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="senha">Senha</Label>
                  <div className="relative">
                    <Lock className="absolute top-3.5 left-3 size-4 text-muted-foreground" />
                    <Input id="senha" type="password" required className="h-11 pl-9" value={password}
                      onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
                  </div>
                </div>
                <Button type="submit" className="h-11 w-full" disabled={busy}>
                  {busy ? <Loader2 className="size-4 animate-spin" /> : null} Entrar
                </Button>
                <button type="button" onClick={forgot} className="w-full text-xs text-muted-foreground hover:text-foreground">
                  Esqueci minha senha
                </button>
              </form>
            </TabsContent>

            <TabsContent value="criar">
              {sent ? (
                <div className="space-y-2 pt-6 text-sm">
                  <p className="font-medium">Confirme seu e-mail</p>
                  <p className="text-muted-foreground">
                    Enviamos um link de confirmação para <strong>{email}</strong>. Depois de confirmar,
                    volte aqui e entre com sua senha.
                  </p>
                </div>
              ) : (
                <form className="space-y-4 pt-4" onSubmit={signUp}>
                  <div className="space-y-1.5">
                    <Label htmlFor="nome">Nome completo</Label>
                    <div className="relative">
                      <User className="absolute top-3.5 left-3 size-4 text-muted-foreground" />
                      <Input id="nome" required className="h-11 pl-9" value={name}
                        onChange={(e) => setName(e.target.value)} placeholder="Seu nome" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="email-novo">E-mail</Label>
                    <div className="relative">
                      <Mail className="absolute top-3.5 left-3 size-4 text-muted-foreground" />
                      <Input id="email-novo" type="email" required className="h-11 pl-9" value={email}
                        onChange={(e) => setEmail(e.target.value)} placeholder="voce@empresa.com.br" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="senha-nova">Senha (mín. 8 caracteres)</Label>
                    <div className="relative">
                      <Lock className="absolute top-3.5 left-3 size-4 text-muted-foreground" />
                      <Input id="senha-nova" type="password" required className="h-11 pl-9" value={password}
                        onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
                    </div>
                  </div>
                  <Button type="submit" className="h-11 w-full" disabled={busy}>
                    {busy ? <Loader2 className="size-4 animate-spin" /> : null} Criar conta
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    A primeira conta criada recebe o perfil de Administrador; as demais entram como Operador BPO.
                  </p>
                </form>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </section>
    </main>
  );
}
