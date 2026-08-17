import { useMemo, useState } from "react";
import { Mail, MapPin, Phone, Search, User } from "lucide-react";
import { useCadastros } from "@/context/cadastros-context";
import { personKindLabel, type PartyRole } from "@/lib/cadastros";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

export function PartyList({ role }: { role: PartyRole }) {
  const { parties } = useCadastros();
  const [q, setQ] = useState("");

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return parties
      .filter((p) => p.role === role)
      .filter(
        (p) =>
          !term ||
          p.name.toLowerCase().includes(term) ||
          p.doc.toLowerCase().includes(term) ||
          p.address.city.toLowerCase().includes(term),
      );
  }, [parties, role, q]);

  return (
    <>
      <div className="mb-4 flex items-center gap-2">
        <div className="relative w-full max-w-sm">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Buscar por nome, documento ou cidade"
            value={q}
            maxLength={80}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <span className="text-xs text-muted-foreground">{list.length} registro(s)</span>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {list.map((p) => (
          <article key={p.id} className="panel flex gap-3 p-4">
            <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary">
              {p.photo ? (
                <img src={p.photo} alt={`Foto de ${p.name}`} className="size-full object-cover" />
              ) : (
                <User className="size-5 text-muted-foreground" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-medium">{p.name}</p>
                  {p.tradeName ? (
                    <p className="truncate text-xs text-muted-foreground">{p.tradeName}</p>
                  ) : null}
                </div>
                <Badge variant={p.active ? "outline" : "secondary"} className={p.active ? "border-primary/40 text-primary" : ""}>
                  {p.active ? "Ativo" : "Inativo"}
                </Badge>
              </div>
              <p className="num mt-2 text-xs text-muted-foreground">{p.doc}</p>
              <p className="mt-1 text-xs text-muted-foreground">{personKindLabel[p.kind]}</p>
              <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                <li className="flex items-center gap-1.5 truncate">
                  <MapPin className="size-3.5 shrink-0" />
                  {p.address.street}, {p.address.number} — {p.address.city}/{p.address.uf}
                </li>
                <li className="flex items-center gap-1.5 truncate">
                  <Mail className="size-3.5 shrink-0" /> {p.email || "—"}
                </li>
                <li className="num flex items-center gap-1.5">
                  <Phone className="size-3.5 shrink-0" /> {p.phone || "—"}
                </li>
              </ul>
            </div>
          </article>
        ))}
        {!list.length ? (
          <p className="text-sm text-muted-foreground">Nenhum registro encontrado.</p>
        ) : null}
      </div>
    </>
  );
}