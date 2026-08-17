import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import {
  initialObligations,
  initialTasks,
  type Obligation,
  type ObligationDoc,
  type Task,
  type TaskColumn,
} from "@/lib/operacoes";

type Ctx = {
  tasks: Task[];
  moveTask: (id: string, column: TaskColumn) => void;
  addTask: (t: Omit<Task, "id">) => void;
  obligations: Obligation[];
  attachDoc: (id: string, doc: ObligationDoc) => void;
  setObligationStatus: (id: string, status: Obligation["status"]) => void;
  addObligation: (o: Omit<Obligation, "id">) => void;
};

const OperacoesContext = createContext<Ctx | null>(null);

export function OperacoesProvider({ children }: { children: ReactNode }) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [obligations, setObligations] = useState<Obligation[]>(initialObligations);

  const value = useMemo<Ctx>(
    () => ({
      tasks,
      obligations,
      moveTask: (id, column) =>
        setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, column } : t))),
      addTask: (t) => setTasks((prev) => [{ ...t, id: `t${Date.now()}` }, ...prev]),
      attachDoc: (id, doc) =>
        setObligations((prev) =>
          prev.map((o) => (o.id === id ? { ...o, docs: [...o.docs, doc] } : o)),
        ),
      setObligationStatus: (id, status) =>
        setObligations((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o))),
      addObligation: (o) =>
        setObligations((prev) => [{ ...o, id: `ob${Date.now()}` }, ...prev]),
    }),
    [tasks, obligations],
  );

  return <OperacoesContext.Provider value={value}>{children}</OperacoesContext.Provider>;
}

export function useOperacoes() {
  const ctx = useContext(OperacoesContext);
  if (!ctx) throw new Error("useOperacoes deve ser usado dentro de OperacoesProvider");
  return ctx;
}