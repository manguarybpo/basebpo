import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { clients as defaultClients, type Client } from "@/lib/mock-data";
import { useSession } from "@/context/session-context";
import { useAuth } from "@/context/auth-context";
import { fetchClients } from "@/lib/remote";
import { segments, type Segment, type SegmentId } from "@/lib/segments";

export type ClientScope = "ativo" | "todos";

type Ctx = {
  client: Client;
  clients: Client[];
  setClientId: (id: string) => void;
  chosen: boolean;
  clearClient: () => void;
  segment: Segment;
  setSegment: (id: SegmentId) => void;
  scope: ClientScope;
  setScope: (s: ClientScope) => void;
  scopedClientIds: string[];
  refreshClients: () => Promise<void>;
};

const ClientContext = createContext<Ctx | null>(null);

export function ClientProvider({ children }: { children: ReactNode }) {
  const { allowedClientIds, user } = useSession();
  const { user: authUser } = useAuth();
  const [clientId, setClientIdState] = useState<string | null>(null);
  const [scope, setScope] = useState<ClientScope>("ativo");
  const [overrides, setOverrides] = useState<Record<string, SegmentId>>({});
  const [remote, setRemote] = useState<Client[] | null>(null);

  const storageKey = `agrobpo:client:${user.id}`;

  const loadClients = async () => {
    try {
      const rows = await fetchClients();
      if (rows && rows.length > 0) {
        setRemote(rows);
      }
    } catch {
      // Mantém lista atual
    }
  };

  useEffect(() => {
    void loadClients();
  }, [authUser?.id]);

  const setClientId = (id: string) => {
    setClientIdState(id);
    window.localStorage.setItem(storageKey, id);
  };

  useEffect(() => {
    if (user.role === "cliente") {
      setClientIdState(allowedClientIds[0] ?? null);
    } else {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        setClientIdState(saved);
      }
    }
    setScope("ativo");
  }, [user.id, user.role, allowedClientIds, storageKey]);

  const value = useMemo<Ctx>(() => {
    const source = remote && remote.length > 0 ? remote : defaultClients;
    const scopedList = user.role === "admin" ? source : source.filter((c) => allowedClientIds.includes(c.id));

    const base = scopedList.length ? scopedList : source;
    const list = base.map((c) => ({ ...c, segment: overrides[c.id] ?? c.segment }));
    const client = list.find((c) => c.id === clientId) ?? list[0]!;

    return {
      client,
      clients: list,
      setClientId,
      chosen: clientId !== null,
      clearClient: () => {
        window.localStorage.removeItem(storageKey);
        setClientIdState(null);
      },
      segment: segments[client?.segment || "agro"] || segments["agro"],
      setSegment: (id) => setOverrides((prev) => ({ ...prev, [client.id]: id })),
      scope,
      setScope,
      scopedClientIds: [client.id],
      refreshClients: loadClients,
    };
  }, [clientId, allowedClientIds, scope, overrides, storageKey, remote, user.role]);

  return <ClientContext.Provider value={value}>{children}</ClientContext.Provider>;
}

export function useActiveClient() {
  const ctx = useContext(ClientContext);
  if (!ctx) throw new Error("useActiveClient deve ser usado dentro de ClientProvider");
  return ctx;
}
