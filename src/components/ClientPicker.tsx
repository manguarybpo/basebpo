import { useMemo, useState } from "react";
import { Building2, Leaf, Search, ShieldCheck, User } from "lucide-react";
import { useActiveClient } from "@/context/client-context";
import { useSession } from "@/context/session-context";
import { roleLabel } from "@/lib/roles";
import { segments } from "@/lib/segments";
import { num } from "@/lib/format";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { NewClientDialog } from "@/components/NewClientDialog";

const kindLabel: Record<string, string> = {
  PF: "Pessoa Física",
  PJ: "Pessoa Jurídica",
  RURAL: "Produtor Rural",
};

export function ClientPicker() {
  const { clients, setClientId } = useActiveClient();
  const { user } = useSession();
  const [q, setQ] = useState("");

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return clients.filter(
      (c) =>
        !term ||
        c.name.toLowerCase().includes(term) ||
        c.doc.toLowerCase().includes(term) ||
        c.city.toLowerCase().includes(term),
    );
  }, [clients, q]);

  return (
    <div className="min-h-screen bg-background px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs tracking-widest text-muted-foreground uppercase">
              Sessão iniciada
            </p>
            <h1 className="mt-1 text-2xl font-bold">Olá, {user.name.split(" ")[0]}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Escolha o cliente que você vai operar. Todos os dados, cadastros e documentos são
              individuais por cliente.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="gap-1 border-info/40 text-info">
              <ShieldCheck className="size-3" /> {roleLabel[user.role]}
            </Badge>
            {(user.role === "admin" || user.role === "bpo") ? (
              <NewClientDialog onCreated={setClientId} />
            ) : null}
          </div>
        </div>

        <div className="relative mb-4 max-w-sm">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Buscar cliente por nome, documento ou cidade"
            value={q}
            maxLength={80}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        <ul className="grid gap-3 md:grid-cols-2">
          {list.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => setClientId(c.id)}
                className="panel w-full p-4 text-left transition-colors hover:border-primary/50"
              >
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-secondary text-muted-foreground">
                    {c.segment === "agro" ? (
                      <Leaf className="size-5" />
                    ) : c.kind === "PF" ? (
                      <User className="size-5" />
                    ) : (
                      <Building2 className="size-5" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{c.name}</p>
                    <p className="num text-xs text-muted-foreground">
                      {kindLabel[c.kind]} · {c.doc}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {c.city} · {segments[c.segment].label}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                      <span className="num rounded-md bg-secondary px-2 py-1">
                        Saldo R$ {num(c.balance)}
                      </span>
                      <span className="rounded-md bg-secondary px-2 py-1">
                        {c.pendingRecon} a conciliar
                      </span>
                    </div>
                  </div>
                </div>
              </button>
            </li>
          ))}
          {!list.length ? (
            <p className="text-sm text-muted-foreground">Nenhum cliente encontrado.</p>
          ) : null}
        </ul>
      </div>
    </div>
  );
}
