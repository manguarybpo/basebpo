import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { users, canAccess, type ModuleId, type UserProfile } from "@/lib/roles";
import { clients } from "@/lib/mock-data";

type Ctx = {
  user: UserProfile;
  users: UserProfile[];
  setUserId: (id: string) => void;
  allowedClientIds: string[];
  can: (moduleId: ModuleId) => boolean;
};

const SessionContext = createContext<Ctx | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [userId, setUserIdState] = useState(users[0]!.id);

  useEffect(() => {
    const saved = window.localStorage.getItem("agrobpo:user");
    if (saved && users.some((u) => u.id === saved)) setUserIdState(saved);
  }, []);

  const setUserId = (id: string) => {
    setUserIdState(id);
    window.localStorage.setItem("agrobpo:user", id);
  };
  const value = useMemo<Ctx>(() => {
    const user = users.find((u) => u.id === userId) ?? users[0]!;
    const allowedClientIds = (user.clientIds ?? clients.map((c) => c.id)).filter((id) =>
      clients.some((c) => c.id === id),
    );
    return {
      user,
      users,
      setUserId,
      allowedClientIds,
      can: (moduleId: ModuleId) => canAccess(user.role, moduleId),
    };
  }, [userId]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession deve ser usado dentro de SessionProvider");
  return ctx;
}
