import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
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

const TASKS_KEY = "agrobpo:tasks";
const OBRIG_KEY = "agrobpo:obrigacoes";

function restore<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function OperacoesProvider({ children }: { children: ReactNode }) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [obligations, setObligations] = useState<Obligation[]>(initialObligations);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setTasks(restore(TASKS_KEY, initialTasks));
    setObligations(restore(OBRIG_KEY, initialObligations));
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
      window.localStorage.setItem(OBRIG_KEY, JSON.stringify(obligations));
    } catch {
      /* armazenamento indisponível */
    }
  }, [ready, tasks, obligations]);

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