import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { initialTasks, type Obligation, type ObligationDoc, type Task, type TaskColumn } from "@/lib/operacoes";
import { useAuth } from "@/context/auth-context";
import { fetchObligations, insertObligation, updateObligation } from "@/lib/remote";

type Ctx = {
  tasks: Task[];
  moveTask: (id: string, column: TaskColumn) => void;
  addTask: (t: Omit<Task, "id">) => void;
  obligations: Obligation[];
  attachDoc: (id: string, doc: ObligationDoc) => void;
  setObligationStatus: (id: string, status: Obligation["status"]) => void;
  addObligation: (o: Omit<Obligation, "id">) => void;
  approveObligationAsClient: (id: string) => Promise<void>;
};

const OperacoesContext = createContext<Ctx | null>(null);

const TASKS_KEY = "agrobpo:tasks";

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
  const { user: authUser } = useAuth();
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [obligations, setObligations] = useState<Obligation[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setTasks(restore(TASKS_KEY, initialTasks));
    setReady(true);
  }, []);

  // obrigações vêm do banco de dados (não se perdem ao recarregar)
  useEffect(() => {
    if (!authUser) {
      setObligations([]);
      return;
    }
    let active = true;
    void fetchObligations()
      .then((rows) => {
        if (active) setObligations(rows);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [authUser?.id]);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
    } catch {
      /* armazenamento indisponível */
    }
  }, [ready, tasks]);

  const value = useMemo<Ctx>(
    () => ({
      tasks,
      obligations,
      moveTask: (id, column) => setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, column } : t))),
      addTask: (t) => setTasks((prev) => [{ ...t, id: `t${Date.now()}` }, ...prev]),
      attachDoc: (id, doc) => {
        const next = [...(obligations.find((o) => o.id === id)?.docs ?? []), doc];
        setObligations((prev) => prev.map((o) => (o.id === id ? { ...o, docs: next } : o)));
        void updateObligation(id, { docs: next }).catch(() => undefined);
      },
      setObligationStatus: (id, status) => {
        setObligations((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
        void updateObligation(id, { status }).catch(() => undefined);
      },
      addObligation: (o) => {
        void insertObligation(o)
          .then((saved) => setObligations((prev) => [saved, ...prev]))
          .catch(() => undefined);
      },
      // Usada pelo Portal do Cliente — propaga o erro (sem catch silencioso)
      // pra tela poder avisar o cliente se a aprovação não for salva.
      approveObligationAsClient: async (id: string) => {
        const nowIso = new Date().toISOString();
        await updateObligation(id, {
          client_approved_at: nowIso,
          client_approved_by: authUser?.id ?? null,
        });
        setObligations((prev) => prev.map((o) => (o.id === id ? { ...o, clientApprovedAt: nowIso } : o)));
      },
    }),
    [tasks, obligations, authUser?.id],
  );

  return <OperacoesContext.Provider value={value}>{children}</OperacoesContext.Provider>;
}

export function useOperacoes() {
  const ctx = useContext(OperacoesContext);
  if (!ctx) throw new Error("useOperacoes deve ser usado dentro de OperacoesProvider");
  return ctx;
}
