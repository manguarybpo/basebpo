import { useEffect, useMemo, useState } from "react";
import { Loader2, ShieldCheck, Users } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useActiveClient } from "@/context/client-context";
import { useAuth, MASTER_EMAIL } from "@/context/auth-context";
import {
  fetchAccessPairs,
  fetchUsersWithRoles,
  grantAccess,
  revokeAccess,
  type AccessUser,
} from "@/lib/remote";
import { roleLabel, type Role } from "@/lib/roles";

export function ClientAccessPanel() {
  const { clients } = useActiveClient();
  const { isMaster } = useAuth();
  const [users, setUsers] = useState<AccessUser[]>([]);
  const [pairs, setPairs] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [u, p] = await Promise.all([fetchUsersWithRoles(), fetchAccessPairs()]);
        if (!active) return;
        setUsers(u);
        setPairs(new Set(p.map((r) => `${r.user_id}:${r.client_id}`)));
      } catch {
        toast.error("Não foi possível carregar os acessos.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return users.filter(
      (u) => !term || u.name.toLowerCase().includes(term) || u.email.toLowerCase().includes(term),
    );
  }, [users, q]);

  const toggle = async (userId: string, clientId: string, next: boolean) => {
    const key = `${userId}:${clientId}`;
    setBusy(key);
    try {
      if (next) await grantAccess(userId, clientId);
      else await revokeAccess(userId, clientId);
      setPairs((prev) => {
        const copy = new Set(prev);
        if (next) copy.add(key);
        else copy.delete(key);
        return copy;
      });
      toast.success(next ? "Acesso autorizado" : "Acesso removido");
    } catch {
      toast.error("Não foi possível alterar o acesso (somente o administrador pode).");
    } finally {
      setBusy(null);
    }
  };

  if (loading) {
    return (
      <div className="panel flex items-center gap-2 p-6 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Carregando usuários e acessos…
      </div>
    );
  }

  if (!isMaster) {
    return (
      <div className="panel flex items-start gap-3 p-6 text-sm text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 text-primary" />
        <span>
          Somente a conta mestre <strong>{MASTER_EMAIL}</strong> pode autorizar ou remover o acesso
          de usuários aos clientes.
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="panel flex flex-wrap items-center gap-3 p-4 text-sm text-muted-foreground">
        <ShieldCheck className="size-4 text-primary" />
        Autorize ou remova o acesso de cada usuário a cada cliente. Apenas a conta mestre
        ({MASTER_EMAIL}) pode alterar estas permissões.
      </div>

      <div className="max-w-sm">
        <Input
          placeholder="Buscar usuário por nome ou e-mail"
          value={q}
          maxLength={80}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[48rem] text-sm">
          <thead className="border-b border-border text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Usuário</th>
              {clients.map((c) => (
                <th key={c.id} className="px-3 py-3 text-center">
                  {c.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.map((u) => {
              const isAdmin = u.role === "admin";
              return (
                <tr key={u.id} className="border-b border-border/60 last:border-0">
                  <td className="px-4 py-3">
                    <p className="font-medium">{u.name}</p>
                    <p className="text-xs text-muted-foreground">{u.email}</p>
                    <Badge variant="outline" className="mt-1 text-[10px]">
                      <Users className="size-3" /> {roleLabel[u.role as Role] ?? u.role}
                    </Badge>
                  </td>
                  {clients.map((c) => {
                    const key = `${u.id}:${c.id}`;
                    return (
                      <td key={c.id} className="px-3 py-3 text-center">
                        <Switch
                          checked={isAdmin || pairs.has(key)}
                          disabled={isAdmin || busy === key}
                          aria-label={`${u.name} pode ver ${c.name}`}
                          onCheckedChange={(v) => void toggle(u.id, c.id, v)}
                        />
                      </td>
                    );
                  })}
                </tr>
              );
            })}
            {!list.length ? (
              <tr>
                <td className="px-4 py-6 text-sm text-muted-foreground" colSpan={clients.length + 1}>
                  Nenhum usuário encontrado.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
