import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  users,
  canAccess,
  defaultRolePermissions,
  lockedForAdmin,
  type ModuleId,
  type PermissionMatrix,
  type Role,
  type UserProfile,
} from "@/lib/roles";
import { clients } from "@/lib/mock-data";

type Ctx = {
  user: UserProfile;
  users: UserProfile[];
  setUserId: (id: string) => void;
  allowedClientIds: string[];
  can: (moduleId: ModuleId) => boolean;
  permissions: PermissionMatrix;
  toggleModule: (role: Role, moduleId: ModuleId) => void;
  setRoleModules: (role: Role, modules: ModuleId[]) => void;
  resetPermissions: () => void;
};

const SessionContext = createContext<Ctx | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [userId, setUserIdState] = useState(users[0]!.id);
  const [permissions, setPermissions] = useState<PermissionMatrix>(defaultRolePermissions);

  useEffect(() => {
    const saved = window.localStorage.getItem("agrobpo:user");
    if (saved && users.some((u) => u.id === saved)) setUserIdState(saved);
    const savedPerms = window.localStorage.getItem("agrobpo:permissions");
    if (savedPerms) {
      try {
        const parsed = JSON.parse(savedPerms) as PermissionMatrix;
        if (parsed.admin && parsed.bpo && parsed.cliente) setPermissions(parsed);
      } catch {
        /* ignora json inválido */
      }
    }
  }, []);

  const setUserId = (id: string) => {
    setUserIdState(id);
    window.localStorage.setItem("agrobpo:user", id);
  };

  const persist = (next: PermissionMatrix) => {
    setPermissions(next);
    window.localStorage.setItem("agrobpo:permissions", JSON.stringify(next));
  };

  const setRoleModules = (role: Role, modules: ModuleId[]) =>
    persist({ ...permissions, [role]: modules });

  const toggleModule = (role: Role, moduleId: ModuleId) => {
    if (role === "admin" && lockedForAdmin.includes(moduleId)) return;
    const current = permissions[role];
    setRoleModules(
      role,
      current.includes(moduleId) ? current.filter((m) => m !== moduleId) : [...current, moduleId],
    );
  };

  const resetPermissions = () => persist(defaultRolePermissions);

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
      can: (moduleId: ModuleId) => canAccess(permissions, user.role, moduleId),
      permissions,
      toggleModule,
      setRoleModules,
      resetPermissions,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, permissions]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession deve ser usado dentro de SessionProvider");
  return ctx;
}
