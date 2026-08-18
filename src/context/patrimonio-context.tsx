import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  seedAssets,
  seedExpenses,
  seedProperties,
  seedStock,
  type Asset,
  type Property,
  type RecurringExpense,
  type StockItem,
} from "@/lib/patrimonio";
import { useActiveClient } from "@/context/client-context";

type Ctx = {
  properties: Property[];
  expenses: RecurringExpense[];
  assets: Asset[];
  stock: StockItem[];
  addProperty: (p: Omit<Property, "id" | "clientId">) => void;
  addExpense: (e: Omit<RecurringExpense, "id">) => void;
  toggleExpense: (id: string) => void;
  removeExpense: (id: string) => void;
  addAsset: (a: Omit<Asset, "id" | "clientId">) => void;
  addStockItem: (s: Omit<StockItem, "id" | "clientId">) => void;
  moveStock: (id: string, delta: number) => void;
};

const PatrimonioContext = createContext<Ctx | null>(null);
const STORAGE_KEY = "agrobpo:patrimonio";

type Stored = {
  properties: Property[];
  expenses: RecurringExpense[];
  assets: Asset[];
  stock: StockItem[];
};

export function PatrimonioProvider({ children }: { children: ReactNode }) {
  const { client, scopedClientIds } = useActiveClient();
  const [properties, setProperties] = useState<Property[]>([]);
  const [expenses, setExpenses] = useState<RecurringExpense[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [stock, setStock] = useState<StockItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const saved = JSON.parse(raw) as Partial<Stored>;
        if (saved.properties) setProperties(saved.properties);
        if (saved.expenses) setExpenses(saved.expenses);
        if (saved.assets) setAssets(saved.assets);
        if (saved.stock) setStock(saved.stock);
      } catch {
        /* json inválido */
      }
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ properties, expenses, assets, stock } satisfies Stored),
    );
  }, [hydrated, properties, expenses, assets, stock]);

  const value = useMemo<Ctx>(() => {
    const inScope = <T extends { clientId: string }>(rows: T[], seed: (id: string) => T[]) => {
      const existing = rows.filter((r) => scopedClientIds.includes(r.clientId));
      const missing = scopedClientIds.filter((id) => !rows.some((r) => r.clientId === id));
      return [...existing, ...missing.flatMap((id) => seed(id))];
    };
    const props = inScope(properties, seedProperties);
    const propIds = props.map((p) => p.id);
    const savedExpenseProps = new Set(expenses.map((e) => e.propertyId));
    const seededExpenses = scopedClientIds
      .filter((id) => !properties.some((p) => p.clientId === id))
      .flatMap((id) => seedExpenses(id))
      .filter((e) => !savedExpenseProps.has(e.propertyId));
    const allExpenses = [...expenses.filter((e) => propIds.includes(e.propertyId)), ...seededExpenses];

    return {
      properties: props,
      expenses: allExpenses,
      assets: inScope(assets, seedAssets),
      stock: inScope(stock, seedStock),
      addProperty: (p) =>
        setProperties((prev) => [
          ...(prev.some((x) => x.clientId === client.id) ? [] : seedProperties(client.id)),
          { ...p, clientId: client.id, id: `im${Date.now()}` },
          ...prev,
        ]),
      addExpense: (e) =>
        setExpenses((prev) => [
          ...(prev.length ? [] : allExpenses),
          { ...e, id: `de${Date.now()}` },
          ...prev,
        ]),
      toggleExpense: (id) =>
        setExpenses((prev) =>
          (prev.length ? prev : allExpenses).map((e) =>
            e.id === id ? { ...e, active: !e.active } : e,
          ),
        ),
      removeExpense: (id) =>
        setExpenses((prev) => (prev.length ? prev : allExpenses).filter((e) => e.id !== id)),
      addAsset: (a) =>
        setAssets((prev) => [
          ...(prev.some((x) => x.clientId === client.id) ? [] : seedAssets(client.id)),
          { ...a, clientId: client.id, id: `bm${Date.now()}` },
          ...prev,
        ]),
      addStockItem: (s) =>
        setStock((prev) => [
          ...(prev.some((x) => x.clientId === client.id) ? [] : seedStock(client.id)),
          { ...s, clientId: client.id, id: `es${Date.now()}` },
          ...prev,
        ]),
      moveStock: (id, delta) =>
        setStock((prev) =>
          (prev.some((x) => x.clientId === client.id) ? prev : [...seedStock(client.id), ...prev]).map(
            (s) => (s.id === id ? { ...s, quantity: Math.max(0, s.quantity + delta) } : s),
          ),
        ),
    };
  }, [properties, expenses, assets, stock, client.id, scopedClientIds]);

  return <PatrimonioContext.Provider value={value}>{children}</PatrimonioContext.Provider>;
}

export function usePatrimonio() {
  const ctx = useContext(PatrimonioContext);
  if (!ctx) throw new Error("usePatrimonio deve ser usado dentro de PatrimonioProvider");
  return ctx;
}
