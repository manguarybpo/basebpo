import { supabase } from "@/integrations/supabase/client";
import type { Client, ClientKind } from "@/lib/mock-data";
import type { SegmentId } from "@/lib/segments";
import type { Obligation, ObligationDoc } from "@/lib/operacoes";

type ClientRow = {
  id: string;
  name: string;
  doc: string;
  kind: string;
  segment: string;
  city: string;
  balance: number;
  pending_recon: number;
  due_today: number;
  overdue: number;
  health: string;
  active: boolean;
};

export function toClient(row: ClientRow): Client {
  return {
    id: row.id,
    name: row.name,
    doc: row.doc,
    kind: row.kind as ClientKind,
    segment: row.segment as SegmentId,
    city: row.city,
    balance: Number(row.balance || 0),
    pendingRecon: row.pending_recon || 0,
    dueToday: row.due_today || 0,
    overdue: row.overdue || 0,
    health: (row.health as Client["health"]) ?? "ok",
  };
}

export async function fetchClients(): Promise<Client[]> {
  const { data, error } = await supabase.from("clients").select("*").eq("active", true).order("name");

  if (error) throw error;
  return (data ?? []).map((r) => toClient(r as ClientRow));
}

export type NewClient = {
  id: string;
  name: string;
  doc: string;
  kind: ClientKind;
  segment: SegmentId;
  city: string;
};

export async function createClient(input: NewClient) {
  const { data: authData } = await supabase.auth.getUser();
  const userId = authData?.user?.id;

  const { data, error } = await supabase
    .from("clients")
    .insert({
      id: input.id,
      name: input.name,
      doc: input.doc,
      kind: input.kind,
      segment: input.segment,
      city: input.city,
      balance: 0,
      pending_recon: 0,
      due_today: 0,
      overdue: 0,
      health: "ok",
      active: true,
    })
    .select()
    .single();

  if (error) throw error;

  // Garante que o criador receba acesso imediato ao cliente criado
  if (userId) {
    try {
      await supabase.from("client_access").insert({
        user_id: userId,
        client_id: input.id,
      });
    } catch {
      // Ignora erro se já tiver acesso por ser admin
    }
  }

  return toClient(data as ClientRow);
}

export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

/* ---------- Acesso e Usuários ---------- */

export type AccessUser = { id: string; name: string; email: string; role: string };

export async function fetchUsersWithRoles(): Promise<AccessUser[]> {
  const [{ data: profiles }, { data: roles }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email").order("full_name"),
    supabase.from("user_roles").select("user_id, role"),
  ]);

  const roleById = new Map((roles ?? []).map((r) => [r.user_id, r.role as string]));

  return (profiles ?? []).map((p) => ({
    id: p.id,
    name: p.full_name || p.email || "Usuário",
    email: p.email ?? "",
    role: roleById.get(p.id) ?? "bpo",
  }));
}

export async function fetchAccessPairs() {
  const { data, error } = await supabase.from("client_access").select("user_id, client_id");
  if (error) throw error;
  return data ?? [];
}

export async function grantAccess(userId: string, clientId: string) {
  const { error } = await supabase.from("client_access").insert({ user_id: userId, client_id: clientId });
  if (error) throw error;
}

export async function revokeAccess(userId: string, clientId: string) {
  const { error } = await supabase.from("client_access").delete().eq("user_id", userId).eq("client_id", clientId);
  if (error) throw error;
}

/* ---------- Obrigações e Documentos ---------- */

type ObligationRow = {
  id: string;
  client_id: string;
  title: string;
  category: string;
  competence: string;
  due: string;
  amount: number;
  status: string;
  responsible: string;
  visible_to_client: boolean;
  docs: unknown;
};

export function toObligation(row: ObligationRow): Obligation {
  return {
    id: row.id,
    clientId: row.client_id,
    title: row.title,
    category: row.category as Obligation["category"],
    competence: row.competence,
    due: row.due,
    amount: Number(row.amount || 0),
    status: row.status as Obligation["status"],
    responsible: row.responsible,
    visibleToClient: row.visible_to_client,
    docs: (Array.isArray(row.docs) ? row.docs : []) as ObligationDoc[],
  };
}

export async function fetchObligations(): Promise<Obligation[]> {
  const { data, error } = await supabase.from("obligations").select("*").order("due");
  if (error) throw error;
  return (data ?? []).map((r) => toObligation(r as ObligationRow));
}

export async function insertObligation(o: Omit<Obligation, "id">): Promise<Obligation> {
  const { data, error } = await supabase
    .from("obligations")
    .insert({
      client_id: o.clientId,
      title: o.title,
      category: o.category,
      competence: o.competence,
      due: o.due,
      amount: o.amount,
      status: o.status,
      responsible: o.responsible,
      visible_to_client: o.visibleToClient,
      docs: o.docs,
    })
    .select()
    .single();

  if (error) throw error;
  return toObligation(data as ObligationRow);
}
