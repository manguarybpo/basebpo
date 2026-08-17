import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Loader2, Lock } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Redefinir senha — BPO Flow" },
      { name: "description", content: "Defina uma nova senha para acessar o painel BPO Flow com segurança." },
      { property: "og:title", content: "Redefinir senha — BPO Flow" },
      { property: "og:description", content: "Crie uma nova senha de acesso ao painel BPO Flow." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) { toast.error("Use pelo menos 8 caracteres."); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Senha atualizada.");
    void navigate({ to: "/", replace: true });
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-5">
      <form onSubmit={submit} className="panel w-full max-w-md space-y-4 p-7">
        <h1 className="font-display text-2xl font-bold">Nova senha</h1>
        <p className="text-sm text-muted-foreground">Defina a senha que você usará para entrar.</p>
        <div className="space-y-1.5">
          <Label htmlFor="nova">Senha</Label>
          <div className="relative">
            <Lock className="absolute top-3.5 left-3 size-4 text-muted-foreground" />
            <Input id="nova" type="password" required className="h-11 pl-9" value={password}
              onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
          </div>
        </div>
        <Button type="submit" className="h-11 w-full" disabled={busy}>
          {busy ? <Loader2 className="size-4 animate-spin" /> : null} Salvar senha
        </Button>
      </form>
    </main>
  );
}
