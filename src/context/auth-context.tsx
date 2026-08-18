import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Role } from "@/lib/roles";

type Ctx = {
  loading: boolean;
  session: Session | null;
  user: User | null;
  role: Role | null;
  fullName: string;
  isMaster: boolean;
  signOut: () => Promise<void>;
};

// Mantido para compatibilidade com outros arquivos do sistema
export const MASTER_EMAIL = "iago.carvalho1@mail.uft.edu.br";

// Lista com os 3 Super Administradores com acesso total
export const MASTER_EMAILS: string[] = [
  "iago.carvalho1@mail.uft.edu.br",
  "imanguary@gmail.com",
  "manguarypessoal@gmail.com",
];

const AuthContext = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<Role | null>(null);
  const [fullName, setFullName] = useState("");

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      setLoading(false);
    });

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const uid = session?.user?.id;
    const email = (session?.user?.email ?? "").trim().toLowerCase();

    if (!uid) {
      setRole(null);
      setFullName("");
      return;
    }

    const isMasterUser = MASTER_EMAILS.includes(email);

    let active = true;
    void (async () => {
      try {
        const [{ data: roles }, { data: profile }] = await Promise.all([
          supabase.from("user_roles").select("role").eq("user_id", uid),
          supabase.from("profiles").select("full_name").eq("id", uid).maybeSingle(),
        ]);

        if (!active) return;

        const list = (roles ?? []).map((r) => r.role as Role);

        if (isMasterUser || list.includes("admin" as Role)) {
          setRole("admin" as Role);
        } else {
          setRole((list[0] as Role) ?? ("bpo" as Role));
        }

        setFullName(profile?.full_name || session?.user?.email || "");
      } catch (err) {
        if (!active) return;
        if (isMasterUser) {
          setRole("admin" as Role);
        } else {
          setRole("bpo" as Role);
        }
        setFullName(session?.user?.email || "");
      }
    })();

    return () => {
      active = false;
    };
  }, [session]);

  const currentEmail = (session?.user?.email ?? "").trim().toLowerCase();
  const isMaster = MASTER_EMAILS.includes(currentEmail);

  return (
    <AuthContext.Provider
      value={{
        loading,
        session,
        user: session?.user ?? null,
        role: isMaster ? ("admin" as Role) : role,
        fullName,
        isMaster,
        signOut: async () => {
          await supabase.auth.signOut();
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth deve ser usado dentro de AuthProvider");
  return ctx;
}
