import { Filter } from "lucide-react";
import { useActiveClient } from "@/context/client-context";

/** Aviso do filtro global de cliente para módulos que não abrem cliente automaticamente. */
export function ClientScopeNote() {
  const { scope, client, clients, setScope } = useActiveClient();
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-md border border-border bg-secondary/30 px-4 py-2 text-xs text-muted-foreground">
      <Filter className="size-3.5" />
      {scope === "todos" ? (
        <span>
          Exibindo <strong className="text-foreground">toda a carteira</strong> ({clients.length}{" "}
          clientes).
        </span>
      ) : (
        <span>
          Filtrado pelo cliente ativo <strong className="text-foreground">{client.name}</strong>.
        </span>
      )}
      <button
        type="button"
        onClick={() => setScope(scope === "todos" ? "ativo" : "todos")}
        className="font-medium text-primary hover:underline"
      >
        {scope === "todos" ? "Filtrar só o cliente ativo" : "Ver toda a carteira"}
      </button>
    </div>
  );
}