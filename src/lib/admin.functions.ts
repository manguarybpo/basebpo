import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

export const MASTER_EMAILS = [
  "iago.carvalho1@mail.uft.edu.br",
  "imanguary@gmail.com",
  "manguarypessoal@gmail.com",
];

const NewUser = z.object({
  email: z.string().email().max(160),
  password: z.string().min(8).max(72),
  fullName: z.string().min(1).max(120),
  role: z.enum(["admin", "bpo", "cliente"]),
  approved: z.boolean().default(true),
  clientIds: z.array(z.string().max(60)).max(50).default([]),
});

function assertMaster(claims: Record<string, unknown> | null | undefined) {
  const email = String((claims as { email?: string } | null)?.email ?? "").trim().toLowerCase();
  if (!MASTER_EMAILS.includes(email)) throw new Error("Apenas as contas mestres podem gerenciar usuários.");
  return email;
}

/** Cria a conta já confirmada, define o papel, a aprovação e os clientes liberados. */
export const adminCreateUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => NewUser.parse(input))
  .handler(async ({ data, context }) => {
    assertMaster(context.claims as Record<string, unknown>);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      user_metadata: { full_name: data.fullName },
    });
    if (error || !created.user) throw new Error(error?.message ?? "Não foi possível criar a conta.");
    const uid = created.user.id;

    await supabaseAdmin.from("profiles").upsert({ id: uid, full_name: data.fullName, email: data.email });
    await supabaseAdmin.from("user_roles").delete().eq("user_id", uid);
    await supabaseAdmin.from("user_roles").insert({ user_id: uid, role: data.role });
    await supabaseAdmin.from("user_approvals").upsert({
      user_id: uid,
      status: data.approved ? "approved" : "pending",
      approved_at: data.approved ? new Date().toISOString() : null,
    });
    if (data.clientIds.length) {
      await supabaseAdmin
        .from("client_access")
        .insert(data.clientIds.map((client_id) => ({ user_id: uid, client_id })));
    }
    return { id: uid, email: data.email };
  });

/** Redefine a senha de um usuário (somente contas mestres). */
export const adminResetPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ userId: z.string().uuid(), password: z.string().min(8).max(72) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    assertMaster(context.claims as Record<string, unknown>);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.updateUserById(data.userId, {
      password: data.password,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Remove definitivamente a conta de um usuário. */
export const adminDeleteUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const email = assertMaster(context.claims as Record<string, unknown>);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: target } = await supabaseAdmin.auth.admin.getUserById(data.userId);
    const targetEmail = (target?.user?.email ?? "").toLowerCase();
    if (MASTER_EMAILS.includes(targetEmail) && targetEmail !== email) {
      throw new Error("Não é possível excluir outra conta mestre.");
    }
    const { error } = await supabaseAdmin.auth.admin.deleteUser(data.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
