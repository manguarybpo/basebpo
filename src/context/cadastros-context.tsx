import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  initialCategories,
  initialCostCenters,
  initialParties,
  seedCategories,
  seedCostCenters,
  type Category,
  type CostCenter,
  type Party,
} from "@/lib/cadastros";
import { useActiveClient } from "@/context/client-context";

type Ctx = {
  parties: Party[];
  addParty: (p: Omit<Party, "id" | "clientId">) => void;
  addParties: (rows: Array<Omit<Party, "id" | "clientId">>) => void;
  categories: Category[];
  addCategory: (c: Omit<Category, "id" | "clientId">) => void;
  addCategories: (rows: Array<Omit<Category, "id" | "clientId">>) => void;
  costCenters: CostCenter[];
  addCostCenter: (c: Omit<CostCenter, "id" | "clientId">) => void;
  addCostCenters: (rows: Array<Omit<CostCenter, "id" | "clientId">>) => void;
};

const CadastrosContext = createContext<Ctx | null>(null);
const STORAGE_KEY = "agrobpo:cadastros";

type Stored = { parties: Party[]; categories: Category[]; costCenters: CostCenter[] };

export function CadastrosProvider({ children }: { children: ReactNode }) {
  const { client, clients: allClients, scopedClientIds } = useActiveClient();
  const [parties, setParties] = useState<Party[]>(initialParties);
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [costCenters, setCostCenters] = useState<CostCenter[]>(initialCostCenters);
  const [hydrated, setHydrated] = useState(false);

  // restaura os cadastros salvos (por cliente) após o carregamento
  useEffect(() => {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const saved = JSON.parse(raw) as Partial<Stored>;
        if (saved.parties) setParties(saved.parties);
        if (saved.categories) setCategories(saved.categories);
        if (saved.costCenters) setCostCenters(saved.costCenters);
      } catch {
        /* ignora json inválido */
      }
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ parties, categories, costCenters } satisfies Stored),
    );
  }, [hydrated, parties, categories, costCenters]);

  const value = useMemo<Ctx>(
    () => {
      const segmentOf = (id: string) => allClients.find((c) => c.id === id)?.segment;
      const inScope = <T extends { clientId: string }>(
        rows: T[],
        seed: (id: string, segment?: string) => T[],
      ) => {
        const ids = scopedClientIds;
        const existing = rows.filter((r) => ids.includes(r.clientId));
        // clientes sem cadastros ainda recebem o plano padrão individual
        const missing = ids.filter((id) => !rows.some((r) => r.clientId === id));
        return [...existing, ...missing.flatMap((id) => seed(id, segmentOf(id)))];
      };
      return {
        parties: parties.filter((p) => scopedClientIds.includes(p.clientId)),
        categories: inScope(categories, seedCategories),
        costCenters: inScope(costCenters, seedCostCenters),
        addParty: (p) =>
          setParties((prev) => [{ ...p, clientId: client.id, id: `p${Date.now()}` }, ...prev]),
        addParties: (rows) =>
          setParties((prev) => [
            ...rows.map((p, i) => ({ ...p, clientId: client.id, id: `p${Date.now()}-${i}` })),
            ...prev,
          ]),
        addCategory: (c) =>
          setCategories((prev) => [
            ...(prev.some((x) => x.clientId === client.id)
              ? []
              : seedCategories(client.id, client.segment)),
            { ...c, clientId: client.id, id: `c${Date.now()}` },
            ...prev,
          ]),
        addCategories: (rows) =>
          setCategories((prev) => [
            ...(prev.some((x) => x.clientId === client.id)
              ? []
              : seedCategories(client.id, client.segment)),
            ...rows.map((c, i) => ({ ...c, clientId: client.id, id: `c${Date.now()}-${i}` })),
            ...prev,
          ]),
        addCostCenter: (c) =>
          setCostCenters((prev) => [
            ...(prev.some((x) => x.clientId === client.id)
              ? []
              : seedCostCenters(client.id, client.segment)),
            { ...c, clientId: client.id, id: `cc${Date.now()}` },
            ...prev,
          ]),
        addCostCenters: (rows) =>
          setCostCenters((prev) => [
            ...(prev.some((x) => x.clientId === client.id)
              ? []
              : seedCostCenters(client.id, client.segment)),
            ...rows.map((c, i) => ({ ...c, clientId: client.id, id: `cc${Date.now()}-${i}` })),
            ...prev,
          ]),
      };
    },
    [parties, categories, costCenters, client.id, client.segment, allClients, scopedClientIds],
  );

  return <CadastrosContext.Provider value={value}>{children}</CadastrosContext.Provider>;
}

export function useCadastros() {
  const ctx = useContext(CadastrosContext);
  if (!ctx) throw new Error("useCadastros deve ser usado dentro de CadastrosProvider");
  return ctx;
}