import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Role } from "@/lib/roles";

export type ApprovalStatus = "pending" | "approved" | "blocked";

type Ctx = {
  loading: boolean;
  session: Session | null;
  user: User | null;
  role: Role | null;
  fullName: string;
  isMaster: boolean;
  approval: ApprovalStatus | null;
  refreshApproval: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<Role | null>(null);
  const [fullName, setFullName] = useState("");
  const [approval, setApproval] = useState<ApprovalStatus | null>(null);
  const [isMaster, setIsMaster] = useState(false);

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

    if (!uid) {
      setRole(null);
      setFullName("");
      setIsMaster(false);
      return;
    }

    let active = true;
    void (async () => {
      try {
        const [{ data: roles }, { data: profile }, { data: masterFlag, error: masterErr }] = await Promise.all([
          supabase.from("user_roles").select("role").eq("user_id", uid),
          supabase.from("profiles").select("full_name").eq("id", uid).maybeSingle(),
          supabase.rpc("am_i_master"),
        ]);

        if (!active) return;

        const list = (roles ?? []).map((r) => r.role as Role);
        const master = !masterErr && Boolean(masterFlag);

        setIsMaster(master);
        setRole(master || list.includes("admin" as Role) ? ("admin" as Role) : ((list[0] as Role) ?? ("bpo" as Role)));
        setFullName(profile?.full_name || session?.user?.email || "");
      } catch {
        if (!active) return;
        setIsMaster(false);
        setRole("bpo" as Role);
        setFullName(session?.user?.email || "");
      }
    })();

    return () => {
      active = false;
    };
  }, [session]);

  const uid = session?.user?.id ?? null;
  const refreshApproval = useCallback(async () => {
    if (!uid) {
      setApproval(null);
      return;
    }
    const { data } = await supabase.from("user_approvals").select("status").eq("user_id", uid).maybeSingle();
    setApproval(((data?.status as ApprovalStatus) ?? "pending") as ApprovalStatus);
  }, [uid]);

  useEffect(() => {
    void refreshApproval();
  }, [refreshApproval]);

  // Libera/bloqueia o acesso em tempo real assim que a conta mestre muda o status
  useEffect(() => {
    if (!uid) return;

    const channel = supabase
      .channel(`user-approval-${uid}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "user_approvals", filter: `user_id=eq.${uid}` },
        (payload) => {
          const next = (payload.new as { status?: ApprovalStatus } | null)?.status;
          if (next) setApproval(next);
          else void refreshApproval();
        },
      )
      .subscribe();

    const onFocus = () => void refreshApproval();
    window.addEventListener("focus", onFocus);

    return () => {
      window.removeEventListener("focus", onFocus);
      void supabase.removeChannel(channel);
    };
  }, [uid, refreshApproval]);

  return (
    <AuthContext.Provider
      value={{
        loading,
        session,
        user: session?.user ?? null,
        role: isMaster ? ("admin" as Role) : role,
        fullName,
        isMaster,
        approval: isMaster ? "approved" : approval,
        refreshApproval,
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
