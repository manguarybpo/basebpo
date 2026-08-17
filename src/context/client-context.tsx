import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { clients as allClients, type Client } from "@/lib/mock-data";
import { useSession } from "@/context/session-context";

type Ctx = {
  client: Client;
  clients: Client[];
  setClientId: (id: string) => void;
};

const ClientContext = createContext<Ctx | null>(null);

export function ClientProvider({ children }: { children: ReactNode }) {
  const { allowedClientIds } = useSession();
  const [clientId, setClientId] = useState(allClients[0]!.id);
  const value = useMemo<Ctx>(() => {
    const scoped = allClients.filter((c) => allowedClientIds.includes(c.id));
    const list = scoped.length ? scoped : allClients;
    return {
      client: list.find((c) => c.id === clientId) ?? list[0]!,
      clients: list,
      setClientId,
    };
  }, [clientId, allowedClientIds]);
  return <ClientContext.Provider value={value}>{children}</ClientContext.Provider>;
}

export function useActiveClient() {
  const ctx = useContext(ClientContext);
  if (!ctx) throw new Error("useActiveClient deve ser usado dentro de ClientProvider");
  return ctx;
}
