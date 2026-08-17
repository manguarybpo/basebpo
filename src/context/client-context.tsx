import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { clients as allClients, type Client } from "@/lib/mock-data";
import { useSession } from "@/context/session-context";
import { useAuth } from "@/context/auth-context";
import { fetchClients } from "@/lib/remote";
import { segments, type Segment, type SegmentId } from "@/lib/segments";

export type ClientScope = "ativo" | "todos";

type Ctx = {
  client: Client;
  clients: Client[];
  setClientId: (id: string) => void;
  /** false enquanto o operador/master ainda não escolheu o cliente após o login */
  chosen: boolean;
  /** volta para a tela de seleção de cliente */
  clearClient: () => void;
  /** segmento (nicho) do cliente ativo — define o layout */
  segment: Segment;
  setSegment: (id: SegmentId) => void;
  /** filtro global usado pelos módulos que não abrem cliente automático */
  scope: ClientScope;
  setScope: (s: ClientScope) => void;
  /** ids considerados pelo filtro atual */
  scopedClientIds: string[];
  /** recarrega a carteira a partir do banco */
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
      setRemote(rows.length ? rows : null);
    } catch {
      setRemote(null);
    }
  };

  useEffect(() => {
    if (!authUser) {
      setRemote(null);
      return;
    }
    void loadClients();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authUser?.id]);

  const setClientId = (id: string) => {
    setClientIdState(id);
    window.localStorage.setItem(storageKey, id);
  };

  // ao trocar de usuário (login), volta à seleção de cliente (ou retoma a última);
  // perfil "cliente" entra direto na própria empresa
  useEffect(() => {
    if (user.role === "cliente") {
      setClientIdState(allowedClientIds[0] ?? null);
    } else {
      const saved = window.localStorage.getItem(storageKey);
      setClientIdState(saved && allowedClientIds.includes(saved) ? saved : null);
    }
    setScope("ativo");
  }, [user.id, user.role, allowedClientIds, storageKey]);

  const value = useMemo<Ctx>(() => {
    const source = remote ?? allClients;
    const scopedList = remote
      ? source
      : source.filter((c) => allowedClientIds.includes(c.id));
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
      segment: segments[client.segment],
      setSegment: (id) => setOverrides((prev) => ({ ...prev, [client.id]: id })),
      scope,
      setScope,
      scopedClientIds: scope === "todos" ? list.map((c) => c.id) : [client.id],
      refreshClients: loadClients,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId, allowedClientIds, scope, overrides, storageKey, remote]);
  return <ClientContext.Provider value={value}>{children}</ClientContext.Provider>;
}

export function useActiveClient() {
  const ctx = useContext(ClientContext);
  if (!ctx) throw new Error("useActiveClient deve ser usado dentro de ClientProvider");
  return ctx;
}
