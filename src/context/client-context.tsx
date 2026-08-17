import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { clients as allClients, type Client } from "@/lib/mock-data";
import { useSession } from "@/context/session-context";
import { segments, type Segment, type SegmentId } from "@/lib/segments";

export type ClientScope = "ativo" | "todos";

type Ctx = {
  client: Client;
  clients: Client[];
  setClientId: (id: string) => void;
  /** segmento (nicho) do cliente ativo — define o layout */
  segment: Segment;
  setSegment: (id: SegmentId) => void;
  /** filtro global usado pelos módulos que não abrem cliente automático */
  scope: ClientScope;
  setScope: (s: ClientScope) => void;
  /** ids considerados pelo filtro atual */
  scopedClientIds: string[];
};

const ClientContext = createContext<Ctx | null>(null);

export function ClientProvider({ children }: { children: ReactNode }) {
  const { allowedClientIds } = useSession();
  const [clientId, setClientId] = useState(allClients[0]!.id);
  const [scope, setScope] = useState<ClientScope>("ativo");
  const [overrides, setOverrides] = useState<Record<string, SegmentId>>({});

  const value = useMemo<Ctx>(() => {
    const scopedList = allClients.filter((c) => allowedClientIds.includes(c.id));
    const base = scopedList.length ? scopedList : allClients;
    const list = base.map((c) => ({ ...c, segment: overrides[c.id] ?? c.segment }));
    const client = list.find((c) => c.id === clientId) ?? list[0]!;
    return {
      client,
      clients: list,
      setClientId,
      segment: segments[client.segment],
      setSegment: (id) => setOverrides((prev) => ({ ...prev, [client.id]: id })),
      scope,
      setScope,
      scopedClientIds: scope === "todos" ? list.map((c) => c.id) : [client.id],
    };
  }, [clientId, allowedClientIds, scope, overrides]);
  return <ClientContext.Provider value={value}>{children}</ClientContext.Provider>;
}

export function useActiveClient() {
  const ctx = useContext(ClientContext);
  if (!ctx) throw new Error("useActiveClient deve ser usado dentro de ClientProvider");
  return ctx;
}
