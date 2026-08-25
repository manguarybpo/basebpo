import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  seedCategories,
  seedCostCenters,
  type Category,
  type CostCenter,
  type Party,
} from "@/lib/cadastros";
import { useActiveClient } from "@/context/client-context";
import { useAuth } from "@/context/auth-context";
import {
  fetchCategories,
  fetchCostCenters,
  fetchParties,
  insertCategories,
  insertCostCenters,
  insertParties,
  insertParty,
} from "@/lib/remote";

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

export function CadastrosProvider({ children }: { children: ReactNode }) {
  const { client, clients: allClients, scopedClientIds } = useActiveClient();
  const { user: authUser } = useAuth();
  const [parties, setParties] = useState<Party[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [costCenters, setCostCenters] = useState<CostCenter[]>([]);

  // cadastros vêm do banco de dados (não se perdem ao recarregar, sincronizam entre a equipe)
  useEffect(() => {
    if (!authUser) {
      setParties([]);
      setCategories([]);
      setCostCenters([]);
      return;
    }
    let active = true;
    void fetchParties()
      .then((rows) => {
        if (active) setParties(rows);
      })
      .catch(() => undefined);
    void fetchCategories()
      .then((rows) => {
        if (active) setCategories(rows);
      })
      .catch(() => undefined);
    void fetchCostCenters()
      .then((rows) => {
        if (active) setCostCenters(rows);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [authUser?.id]);

  const value = useMemo<Ctx>(() => {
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
      addParty: (p) => {
        void insertParty({ ...p, clientId: client.id })
          .then((saved) => setParties((prev) => [saved, ...prev]))
          .catch(() => undefined);
      },
      addParties: (rows) => {
        void insertParties(rows.map((p) => ({ ...p, clientId: client.id })))
          .then((saved) => setParties((prev) => [...saved, ...prev]))
          .catch(() => undefined);
      },
      addCategory: (c) => {
        const needsSeed = !categories.some((x) => x.clientId === client.id);
        const toInsert = [
          ...(needsSeed ? seedCategories(client.id, client.segment) : []),
          { ...c, clientId: client.id },
        ];
        void insertCategories(toInsert)
          .then((saved) => setCategories((prev) => [...saved, ...prev]))
          .catch(() => undefined);
      },
      addCategories: (rows) => {
        const needsSeed = !categories.some((x) => x.clientId === client.id);
        const toInsert = [
          ...(needsSeed ? seedCategories(client.id, client.segment) : []),
          ...rows.map((c) => ({ ...c, clientId: client.id })),
        ];
        void insertCategories(toInsert)
          .then((saved) => setCategories((prev) => [...saved, ...prev]))
          .catch(() => undefined);
      },
      addCostCenter: (c) => {
        const needsSeed = !costCenters.some((x) => x.clientId === client.id);
        const toInsert = [
          ...(needsSeed ? seedCostCenters(client.id, client.segment) : []),
          { ...c, clientId: client.id },
        ];
        void insertCostCenters(toInsert)
          .then((saved) => setCostCenters((prev) => [...saved, ...prev]))
          .catch(() => undefined);
      },
      addCostCenters: (rows) => {
        const needsSeed = !costCenters.some((x) => x.clientId === client.id);
        const toInsert = [
          ...(needsSeed ? seedCostCenters(client.id, client.segment) : []),
          ...rows.map((c) => ({ ...c, clientId: client.id })),
        ];
        void insertCostCenters(toInsert)
          .then((saved) => setCostCenters((prev) => [...saved, ...prev]))
          .catch(() => undefined);
      },
    };
  }, [parties, categories, costCenters, client.id, client.segment, allClients, scopedClientIds]);

  return <CadastrosContext.Provider value={value}>{children}</CadastrosContext.Provider>;
}

export function useCadastros() {
  const ctx = useContext(CadastrosContext);
  if (!ctx) throw new Error("useCadastros deve ser usado dentro de CadastrosProvider");
  return ctx;
}
