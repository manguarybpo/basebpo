import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import {
  initialCategories,
  initialCostCenters,
  initialParties,
  type Category,
  type CostCenter,
  type Party,
} from "@/lib/cadastros";

type Ctx = {
  parties: Party[];
  addParty: (p: Omit<Party, "id">) => void;
  categories: Category[];
  addCategory: (c: Omit<Category, "id">) => void;
  costCenters: CostCenter[];
  addCostCenter: (c: Omit<CostCenter, "id">) => void;
};

const CadastrosContext = createContext<Ctx | null>(null);

export function CadastrosProvider({ children }: { children: ReactNode }) {
  const [parties, setParties] = useState<Party[]>(initialParties);
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [costCenters, setCostCenters] = useState<CostCenter[]>(initialCostCenters);

  const value = useMemo<Ctx>(
    () => ({
      parties,
      categories,
      costCenters,
      addParty: (p) => setParties((prev) => [{ ...p, id: `p${Date.now()}` }, ...prev]),
      addCategory: (c) => setCategories((prev) => [{ ...c, id: `c${Date.now()}` }, ...prev]),
      addCostCenter: (c) => setCostCenters((prev) => [{ ...c, id: `cc${Date.now()}` }, ...prev]),
    }),
    [parties, categories, costCenters],
  );

  return <CadastrosContext.Provider value={value}>{children}</CadastrosContext.Provider>;
}

export function useCadastros() {
  const ctx = useContext(CadastrosContext);
  if (!ctx) throw new Error("useCadastros deve ser usado dentro de CadastrosProvider");
  return ctx;
}