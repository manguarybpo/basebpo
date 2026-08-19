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
    balance: Number(row.balance),
    pendingRecon: row.pending_recon,
    dueToday: row.due_today,
    overdue: row.overdue,
    health: (row.health as Client["health"]) ?? "ok",
  };
}

export async function fetchClients(): Promise<Client[]> {
  const { data, error } = await supabase
    .from("clients")
    .select("*")
    .eq("active", true)
    .order("name");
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
  const { data, error } = await supabase.from("clients").insert(input).select().single();
  if (error) throw error;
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

/* ---------- acesso por cliente ---------- */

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
  const { error } = await supabase
    .from("client_access")
    .delete()
    .eq("user_id", userId)
    .eq("client_id", clientId);
  if (error) throw error;
}

/* ---------- obrigações ---------- */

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
    amount: Number(row.amount),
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

export async function updateObligation(
  id: string,
  patch: { status?: string; docs?: ObligationDoc[]; visible_to_client?: boolean },
) {
  const { error } = await supabase.from("obligations").update(patch).eq("id", id);
  if (error) throw error;
}

/* ---------- documentos lidos pela IA ---------- */

export type StoredDoc = {
  id: string;
  clientId: string;
  arquivo: string;
  tipo: string;
  emissor: string;
  documento: string;
  valor: number;
  vencimento: string;
  competencia: string;
  categoria: string;
  linhaDigitavel: string;
  resumo: string;
  confianca: number;
  enviado: boolean;
};

type DocRow = {
  id: string;
  client_id: string;
  arquivo: string;
  tipo: string;
  emissor: string;
  documento: string;
  valor: number;
  vencimento: string | null;
  competencia: string;
  categoria: string;
  linha_digitavel: string;
  resumo: string;
  confianca: number;
  enviado: boolean;
};

function toDoc(row: DocRow): StoredDoc {
  return {
    id: row.id,
    clientId: row.client_id,
    arquivo: row.arquivo,
    tipo: row.tipo,
    emissor: row.emissor,
    documento: row.documento,
    valor: Number(row.valor),
    vencimento: row.vencimento ?? "",
    competencia: row.competencia,
    categoria: row.categoria,
    linhaDigitavel: row.linha_digitavel,
    resumo: row.resumo,
    confianca: Number(row.confianca),
    enviado: row.enviado,
  };
}

export async function fetchDocs(clientId: string): Promise<StoredDoc[]> {
  const { data, error } = await supabase
    .from("documents")
    .select("*")
    .eq("client_id", clientId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((r) => toDoc(r as DocRow));
}

export async function insertDoc(
  clientId: string,
  userId: string,
  d: Omit<StoredDoc, "id" | "clientId" | "enviado">,
): Promise<StoredDoc> {
  const { data, error } = await supabase
    .from("documents")
    .insert({
      client_id: clientId,
      created_by: userId,
      arquivo: d.arquivo,
      tipo: d.tipo,
      emissor: d.emissor,
      documento: d.documento,
      valor: d.valor,
      vencimento: d.vencimento || null,
      competencia: d.competencia,
      categoria: d.categoria,
      linha_digitavel: d.linhaDigitavel,
      resumo: d.resumo,
      confianca: d.confianca,
    })
    .select()
    .single();
  if (error) throw error;
  return toDoc(data as DocRow);
}

export async function markDocSent(id: string) {
  const { error } = await supabase.from("documents").update({ enviado: true }).eq("id", id);
  if (error) throw error;
}

export async function fetchDocsForClients(clientIds: string[]): Promise<StoredDoc[]> {
  if (clientIds.length === 0) return [];
  const { data, error } = await supabase
    .from("documents")
    .select("*")
    .in("client_id", clientIds)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((r) => toDoc(r as DocRow));
}

/* ---------- aprovação de usuários (somente contas mestres) ---------- */

export type ApprovalStatus = "pending" | "approved" | "blocked";

export async function fetchApprovals(): Promise<Record<string, ApprovalStatus>> {
  const { data, error } = await supabase.from("user_approvals").select("user_id, status");
  if (error) throw error;
  const out: Record<string, ApprovalStatus> = {};
  for (const r of data ?? []) out[r.user_id] = (r.status as ApprovalStatus) ?? "pending";
  return out;
}

export async function fetchMyApproval(userId: string): Promise<ApprovalStatus | null> {
  const { data, error } = await supabase
    .from("user_approvals")
    .select("status")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) return null;
  return (data?.status as ApprovalStatus) ?? null;
}

export async function setApproval(userId: string, status: ApprovalStatus) {
  const { error } = await supabase
    .from("user_approvals")
    .upsert(
      {
        user_id: userId,
        status,
        approved_at: status === "approved" ? new Date().toISOString() : null,
      },
      { onConflict: "user_id" },
    );
  if (error) throw error;
}

export async function setUserRole(userId: string, role: string) {
  const { error: delErr } = await supabase.from("user_roles").delete().eq("user_id", userId);
  if (delErr) throw delErr;
  const { error } = await supabase
    .from("user_roles")
    .insert({ user_id: userId, role: role as "admin" | "bpo" | "cliente" });
  if (error) throw error;
}
