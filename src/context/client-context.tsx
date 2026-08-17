import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { clients, type Client } from "@/lib/mock-data";

type Ctx = {
  client: Client;
  clients: Client[];
  setClientId: (id: string) => void;
};

const ClientContext = createContext<Ctx | null>(null);

export function ClientProvider({ children }: { children: ReactNode }) {
  const [clientId, setClientId] = useState(clients[0]!.id);
  const value = useMemo<Ctx>(
    () => ({
      client: clients.find((c) => c.id === clientId) ?? clients[0]!,
      clients,
      setClientId,
    }),
    [clientId],
  );
  return <ClientContext.Provider value={value}>{children}</ClientContext.Provider>;
}

export function useActiveClient() {
  const ctx = useContext(ClientContext);
  if (!ctx) throw new Error("useActiveClient deve ser usado dentro de ClientProvider");
  return ctx;
}