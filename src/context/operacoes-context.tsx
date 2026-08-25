import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Obligation, ObligationDoc, Task, TaskColumn } from "@/lib/operacoes";
import { useAuth } from "@/context/auth-context";
import {
  fetchObligations,
  fetchTasks,
  insertObligation,
  insertTask,
  updateObligation,
  updateTaskColumn,
} from "@/lib/remote";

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

export function OperacoesProvider({ children }: { children: ReactNode }) {
  const { user: authUser } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [obligations, setObligations] = useState<Obligation[]>([]);

  // tarefas e obrigações vêm do banco de dados (não se perdem ao recarregar)
  useEffect(() => {
    if (!authUser) {
      setTasks([]);
      setObligations([]);
      return;
    }
    let active = true;
    void fetchTasks()
      .then((rows) => {
        if (active) setTasks(rows);
      })
      .catch(() => undefined);
    void fetchObligations()
      .then((rows) => {
        if (active) setObligations(rows);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [authUser?.id]);

  const value = useMemo<Ctx>(
    () => ({
      tasks,
      obligations,
      moveTask: (id, column) => {
        setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, column } : t)));
        void updateTaskColumn(id, column).catch(() => undefined);
      },
      addTask: (t) => {
        void insertTask(t)
          .then((saved) => setTasks((prev) => [saved, ...prev]))
          .catch(() => undefined);
      },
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
        setObligations((prev) =>
          prev.map((o) => (o.id === id ? { ...o, clientApprovedAt: nowIso } : o)),
        );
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
