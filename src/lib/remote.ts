import { supabase } from "@/integrations/supabase/client";
import { clients as mockClients, type Client, type ClientKind } from "@/lib/mock-data";
import type { SegmentId } from "@/lib/segments";
import type { Obligation, ObligationDoc, Task } from "@/lib/operacoes";
import type { Address, Category, CostCenter, Party } from "@/lib/cadastros";
import type { ClientBankAccount, FinancialEntry } from "@/lib/financeiro";
import type { Role } from "@/lib/roles";

const LOCAL_CLIENTS_KEY = "agrobpo:custom_clients_v2";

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

export function getStoredLocalClients(): Client[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_CLIENTS_KEY);
    return raw ? (JSON.parse(raw) as Client[]) : [];
  } catch {
    return [];
  }
}

export function saveStoredLocalClient(client: Client) {
  if (typeof window === "undefined") return;
  try {
    const current = getStoredLocalClients().filter((c) => c.id !== client.id);
    const updated = [client, ...current];
    window.localStorage.setItem(LOCAL_CLIENTS_KEY, JSON.stringify(updated));
  } catch {}
}

export async function fetchClients(): Promise<Client[]> {
  const localList = getStoredLocalClients();
  try {
    const { data, error } = await supabase.from("clients").select("*").eq("active", true).order("name");

    if (error || !data) {
      return [...localList, ...mockClients];
    }

    const remoteClients = data.map((r) => toClient(r as ClientRow));
    const mergedMap = new Map<string, Client>();

    mockClients.forEach((c) => mergedMap.set(c.id, c));
    localList.forEach((c) => mergedMap.set(c.id, c));
    remoteClients.forEach((c) => mergedMap.set(c.id, c));

    return Array.from(mergedMap.values());
  } catch {
    return [...localList, ...mockClients];
  }
}

export type NewClient = {
  id: string;
  name: string;
  doc: string;
  kind: ClientKind;
  segment: SegmentId;
  city: string;
};

export async function createClient(input: NewClient): Promise<Client> {
  const newClientObj: Client = {
    id: input.id,
    name: input.name,
    doc: input.doc,
    kind: input.kind,
    segment: input.segment,
    city: input.city,
    balance: 0,
    pendingRecon: 0,
    dueToday: 0,
    overdue: 0,
    health: "ok",
  };

  saveStoredLocalClient(newClientObj);

  try {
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

    if (!error && data) {
      if (userId) {
        await supabase.from("client_access").insert({
          user_id: userId,
          client_id: input.id,
        });
      }
      return toClient(data as ClientRow);
    }
  } catch {}

  return newClientObj;
}

export async function deleteClient(id: string): Promise<void> {
  if (typeof window !== "undefined") {
    try {
      const current = getStoredLocalClients().filter((c) => c.id !== id);
      window.localStorage.setItem(LOCAL_CLIENTS_KEY, JSON.stringify(current));
    } catch {}
  }

  try {
    const { error } = await supabase.from("clients").delete().eq("id", id);
    if (error) {
      await supabase.from("clients").update({ active: false }).eq("id", id);
    }
  } catch {}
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

export type AccessUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  status?: "ativo" | "pendente" | "bloqueado";
};

export async function fetchUsersWithRoles(): Promise<AccessUser[]> {
  try {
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
      status: "ativo",
    }));
  } catch {
    return [];
  }
}

export async function fetchAccessPairs() {
  try {
    const { data, error } = await supabase.from("client_access").select("user_id, client_id");
    if (error) throw error;
    return data ?? [];
  } catch {
    return [];
  }
}

export async function grantAccess(userId: string, clientId: string) {
  const { error } = await supabase.from("client_access").insert({ user_id: userId, client_id: clientId });
  if (error) throw error;
}

export async function revokeAccess(userId: string, clientId: string) {
  const { error } = await supabase.from("client_access").delete().eq("user_id", userId).eq("client_id", clientId);
  if (error) throw error;
}

/* ---------- Governança & Permissões (real, persistido no Supabase) ---------- */

export type GovernanceUserRow = {
  user_id: string;
  full_name: string | null;
  email: string;
  role: Role;
  status: "pending" | "approved" | "blocked";
  is_master: boolean;
  temp_expires_at: string | null;
  temp_reason: string | null;
};

export async function fetchGovernanceUsers(): Promise<GovernanceUserRow[]> {
  const { data, error } = await supabase.rpc("list_governance_users");
  if (error) throw error;
  return (data ?? []) as GovernanceUserRow[];
}

export async function setUserRole(userId: string, role: Role): Promise<void> {
  const { error } = await supabase.rpc("set_user_role", { _user_id: userId, _role: role });
  if (error) throw error;
}

export async function setUserApproval(
  userId: string,
  status: "pending" | "approved" | "blocked",
  tempExpiresAt?: string,
  tempReason?: string,
): Promise<void> {
  const { error } = await supabase.rpc("set_user_approval", {
    _user_id: userId,
    _status: status,
    _temp_expires_at: tempExpiresAt ?? null,
    _temp_reason: tempReason ?? null,
  });
  if (error) throw error;
}

export type AuditLogRow = {
  id: string;
  created_at: string;
  actor_email: string;
  target_email: string;
  action: string;
  details: string;
  justification: string | null;
  valid_until: string | null;
};

export async function fetchAuditLogs(): Promise<AuditLogRow[]> {
  const { data, error } = await supabase
    .from("governance_audit_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data ?? []) as AuditLogRow[];
}

export async function insertAuditLog(entry: {
  actorEmail: string;
  targetEmail: string;
  action: string;
  details: string;
  justification?: string;
  validUntil?: string;
}): Promise<void> {
  const { error } = await supabase.from("governance_audit_logs").insert({
    actor_email: entry.actorEmail,
    target_email: entry.targetEmail,
    action: entry.action,
    details: entry.details,
    justification: entry.justification ?? null,
    valid_until: entry.validUntil ?? null,
  });
  if (error) throw error;
}

/* ---------- Obrigações Financeiras ---------- */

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
  try {
    const { data, error } = await supabase.from("obligations").select("*").order("due");
    if (error) throw error;
    return (data ?? []).map((r) => toObligation(r as ObligationRow));
  } catch {
    return [];
  }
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

/* ---------- Documentos Lidos por IA ---------- */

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
    valor: Number(row.valor || 0),
    vencimento: row.vencimento ?? "",
    competencia: row.competencia,
    categoria: row.categoria,
    linhaDigitavel: row.linha_digitavel,
    resumo: row.resumo,
    confianca: Number(row.confianca || 0),
    enviado: row.enviado,
  };
}

export async function fetchDocs(clientId: string): Promise<StoredDoc[]> {
  try {
    const { data, error } = await supabase
      .from("documents")
      .select("*")
      .eq("client_id", clientId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((r) => toDoc(r as DocRow));
  } catch {
    return [];
  }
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
  try {
    const { data, error } = await supabase
      .from("documents")
      .select("*")
      .in("client_id", clientIds)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((r) => toDoc(r as DocRow));
  } catch {
    return [];
  }
}

/* ---------- Cadastros (parties, categories, cost centers) ---------- */

type PartyRow = {
  id: string;
  client_id: string;
  role: string;
  kind: string;
  name: string;
  trade_name: string;
  doc: string;
  ie: string;
  email: string;
  phone: string;
  photo: string;
  address: unknown;
  active: boolean;
  note: string;
};

const emptyAddress: Address = { cep: "", street: "", number: "", district: "", city: "", uf: "" };

function toParty(row: PartyRow): Party {
  const addr = (row.address && typeof row.address === "object" ? row.address : {}) as Partial<Address>;
  return {
    id: row.id,
    clientId: row.client_id,
    role: row.role as Party["role"],
    kind: row.kind as Party["kind"],
    name: row.name,
    tradeName: row.trade_name || undefined,
    doc: row.doc,
    ie: row.ie || undefined,
    email: row.email,
    phone: row.phone,
    photo: row.photo || undefined,
    address: { ...emptyAddress, ...addr },
    active: row.active,
    note: row.note || undefined,
  };
}

export async function fetchParties(clientIds: string[]): Promise<Party[]> {
  if (clientIds.length === 0) return [];
  try {
    const { data, error } = await supabase
      .from("parties")
      .select("*")
      .in("client_id", clientIds)
      .order("name");
    if (error) throw error;
    return (data ?? []).map((r) => toParty(r as PartyRow));
  } catch {
    return [];
  }
}

export async function insertParties(
  clientId: string,
  rows: Array<Omit<Party, "id" | "clientId">>,
): Promise<Party[]> {
  if (rows.length === 0) return [];
  const { data, error } = await supabase
    .from("parties")
    .insert(
      rows.map((p) => ({
        client_id: clientId,
        role: p.role,
        kind: p.kind,
        name: p.name,
        trade_name: p.tradeName ?? "",
        doc: p.doc,
        ie: p.ie ?? "",
        email: p.email,
        phone: p.phone,
        photo: p.photo ?? "",
        address: p.address as unknown as Record<string, string>,
        active: p.active,
        note: p.note ?? "",
      })),
    )
    .select();
  if (error) throw error;
  return (data ?? []).map((r) => toParty(r as PartyRow));
}

type CategoryRow = {
  id: string;
  client_id: string;
  code: string;
  name: string;
  type: string;
  group_name: string;
  parent: string;
  dre_line: string;
  active: boolean;
};

function toCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    clientId: row.client_id,
    code: row.code,
    name: row.name,
    type: row.type as Category["type"],
    group: row.group_name,
    parent: row.parent,
    dreLine: row.dre_line,
    active: row.active,
  };
}

export async function fetchCategories(clientIds: string[]): Promise<Category[]> {
  if (clientIds.length === 0) return [];
  try {
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .in("client_id", clientIds)
      .order("code");
    if (error) throw error;
    return (data ?? []).map((r) => toCategory(r as CategoryRow));
  } catch {
    return [];
  }
}

export async function insertCategories(
  clientId: string,
  rows: Array<Omit<Category, "id" | "clientId">>,
): Promise<Category[]> {
  if (rows.length === 0) return [];
  const { data, error } = await supabase
    .from("categories")
    .insert(
      rows.map((c) => ({
        client_id: clientId,
        code: c.code,
        name: c.name,
        type: c.type,
        group_name: c.group,
        parent: c.parent,
        dre_line: c.dreLine,
        active: c.active,
      })),
    )
    .select();
  if (error) throw error;
  return (data ?? []).map((r) => toCategory(r as CategoryRow));
}

type CostCenterRow = {
  id: string;
  client_id: string;
  code: string;
  name: string;
  kind: string;
  hectares: number;
  criteria: string;
  active: boolean;
};

function toCostCenter(row: CostCenterRow): CostCenter {
  return {
    id: row.id,
    clientId: row.client_id,
    code: row.code,
    name: row.name,
    kind: row.kind as CostCenter["kind"],
    hectares: Number(row.hectares || 0),
    criteria: row.criteria as CostCenter["criteria"],
    active: row.active,
  };
}

export async function fetchCostCenters(clientIds: string[]): Promise<CostCenter[]> {
  if (clientIds.length === 0) return [];
  try {
    const { data, error } = await supabase
      .from("cost_centers")
      .select("*")
      .in("client_id", clientIds)
      .order("code");
    if (error) throw error;
    return (data ?? []).map((r) => toCostCenter(r as CostCenterRow));
  } catch {
    return [];
  }
}

export async function insertCostCenters(
  clientId: string,
  rows: Array<Omit<CostCenter, "id" | "clientId">>,
): Promise<CostCenter[]> {
  if (rows.length === 0) return [];
  const { data, error } = await supabase
    .from("cost_centers")
    .insert(
      rows.map((c) => ({
        client_id: clientId,
        code: c.code,
        name: c.name,
        kind: c.kind,
        hectares: c.hectares,
        criteria: c.criteria,
        active: c.active,
      })),
    )
    .select();
  if (error) throw error;
  return (data ?? []).map((r) => toCostCenter(r as CostCenterRow));
}

/* ---------- Tarefas do Kanban ---------- */

type TaskRow = {
  id: string;
  client_id: string;
  title: string;
  column_id: string;
  due: string | null;
  owner: string;
  priority: string;
  tag: string;
};

function toTask(row: TaskRow): Task {
  return {
    id: row.id,
    clientId: row.client_id,
    title: row.title,
    column: row.column_id as Task["column"],
    due: row.due ?? "",
    owner: row.owner,
    priority: row.priority as Task["priority"],
    tag: row.tag,
  };
}

export async function fetchTasks(): Promise<Task[]> {
  try {
    const { data, error } = await supabase.from("tasks").select("*").order("due");
    if (error) throw error;
    return (data ?? []).map((r) => toTask(r as TaskRow));
  } catch {
    return [];
  }
}

export async function insertTask(t: Omit<Task, "id">): Promise<Task> {
  const { data, error } = await supabase
    .from("tasks")
    .insert({
      client_id: t.clientId,
      title: t.title,
      column_id: t.column,
      due: t.due || null,
      owner: t.owner,
      priority: t.priority,
      tag: t.tag,
    })
    .select()
    .single();
  if (error) throw error;
  return toTask(data as TaskRow);
}

export async function updateTask(id: string, patch: Partial<Omit<Task, "id" | "clientId">>) {
  const row: Record<string, unknown> = {};
  if (patch.title !== undefined) row['title'] = patch.title;
  if (patch.column !== undefined) row['column_id'] = patch.column;
  if (patch.due !== undefined) row['due'] = patch.due || null;
  if (patch.owner !== undefined) row['owner'] = patch.owner;
  if (patch.priority !== undefined) row['priority'] = patch.priority;
  if (patch.tag !== undefined) row['tag'] = patch.tag;
  const { error } = await supabase.from("tasks").update(row).eq("id", id);
  if (error) throw error;
}

export async function deleteTask(id: string) {
  const { error } = await supabase.from("tasks").delete().eq("id", id);
  if (error) throw error;
}

/* ---------- Contas bancárias ---------- */

type BankAccountRow = {
  id: string;
  client_id: string;
  bank_name: string;
  type: string;
  code: string;
  agency: string;
  account: string;
  initial_balance: number;
};

function toBankAccount(row: BankAccountRow): ClientBankAccount {
  return {
    id: row.id,
    clientId: row.client_id,
    bankName: row.bank_name,
    type: row.type as ClientBankAccount["type"],
    code: row.code,
    agency: row.agency,
    account: row.account,
    initialBalance: Number(row.initial_balance || 0),
  };
}

export async function fetchBankAccounts(clientId: string): Promise<ClientBankAccount[]> {
  try {
    const { data, error } = await supabase
      .from("bank_accounts")
      .select("*")
      .eq("client_id", clientId)
      .order("created_at");
    if (error) throw error;
    return (data ?? []).map((r) => toBankAccount(r as BankAccountRow));
  } catch {
    return [];
  }
}

export async function insertBankAccount(
  a: Omit<ClientBankAccount, "id">,
): Promise<ClientBankAccount> {
  const { data, error } = await supabase
    .from("bank_accounts")
    .insert({
      client_id: a.clientId,
      bank_name: a.bankName,
      type: a.type,
      code: a.code,
      agency: a.agency,
      account: a.account,
      initial_balance: a.initialBalance,
    })
    .select()
    .single();
  if (error) throw error;
  return toBankAccount(data as BankAccountRow);
}

export async function updateBankAccount(
  id: string,
  patch: Partial<Omit<ClientBankAccount, "id" | "clientId">>,
) {
  const row: Record<string, unknown> = {};
  if (patch.bankName !== undefined) row['bank_name'] = patch.bankName;
  if (patch.type !== undefined) row['type'] = patch.type;
  if (patch.code !== undefined) row['code'] = patch.code;
  if (patch.agency !== undefined) row['agency'] = patch.agency;
  if (patch.account !== undefined) row['account'] = patch.account;
  if (patch.initialBalance !== undefined) row['initial_balance'] = patch.initialBalance;
  const { error } = await supabase.from("bank_accounts").update(row).eq("id", id);
  if (error) throw error;
}

export async function deleteBankAccount(id: string) {
  const { error } = await supabase.from("bank_accounts").delete().eq("id", id);
  if (error) throw error;
}

/* ---------- Lançamentos financeiros ---------- */

type EntryRow = {
  id: string;
  client_id: string;
  type: string;
  description: string;
  counterparty: string;
  category: string;
  cost_center: string;
  due: string | null;
  amount: number;
  status: string;
  is_reconciled: boolean;
  reconciled_account: string | null;
  reconciled_date: string | null;
  account_id: string | null;
  receipts: unknown;
  attachment: string | null;
  installment: string | null;
};

function toEntry(row: EntryRow): FinancialEntry {
  return {
    id: row.id,
    clientId: row.client_id,
    type: row.type as FinancialEntry["type"],
    description: row.description,
    counterparty: row.counterparty,
    category: row.category,
    costCenter: row.cost_center,
    due: row.due ?? "",
    amount: Number(row.amount || 0),
    status: row.status as FinancialEntry["status"],
    isReconciled: row.is_reconciled,
    reconciledAccount: row.reconciled_account ?? undefined,
    reconciledDate: row.reconciled_date ?? undefined,
    accountId: row.account_id ?? undefined,
    receipts: Array.isArray(row.receipts) ? (row.receipts as string[]) : [],
    attachment: row.attachment ?? undefined,
    installment: row.installment ?? undefined,
  };
}

function entryToRow(e: Partial<Omit<FinancialEntry, "id" | "clientId">>) {
  const row: Record<string, unknown> = {};
  if (e.type !== undefined) row['type'] = e.type;
  if (e.description !== undefined) row['description'] = e.description;
  if (e.counterparty !== undefined) row['counterparty'] = e.counterparty;
  if (e.category !== undefined) row['category'] = e.category;
  if (e.costCenter !== undefined) row['cost_center'] = e.costCenter;
  if (e.due !== undefined) row['due'] = e.due || null;
  if (e.amount !== undefined) row['amount'] = e.amount;
  if (e.status !== undefined) row['status'] = e.status;
  if (e.isReconciled !== undefined) row['is_reconciled'] = e.isReconciled;
  if (e.reconciledAccount !== undefined) row['reconciled_account'] = e.reconciledAccount ?? null;
  if (e.reconciledDate !== undefined) row['reconciled_date'] = e.reconciledDate || null;
  if (e.accountId !== undefined) row['account_id'] = e.accountId ?? null;
  if (e.receipts !== undefined) row['receipts'] = e.receipts ?? [];
  if (e.attachment !== undefined) row['attachment'] = e.attachment ?? null;
  if (e.installment !== undefined) row['installment'] = e.installment ?? null;
  return row;
}

export async function fetchEntries(clientId: string): Promise<FinancialEntry[]> {
  try {
    const { data, error } = await supabase
      .from("financial_entries")
      .select("*")
      .eq("client_id", clientId)
      .order("due");
    if (error) throw error;
    return (data ?? []).map((r) => toEntry(r as EntryRow));
  } catch {
    return [];
  }
}

export async function insertEntries(
  clientId: string,
  rows: Array<Omit<FinancialEntry, "id" | "clientId">>,
): Promise<FinancialEntry[]> {
  if (rows.length === 0) return [];
  const { data, error } = await supabase
    .from("financial_entries")
    .insert(rows.map((e) => ({ ...entryToRow(e), client_id: clientId, description: e.description })))
    .select();
  if (error) throw error;
  return (data ?? []).map((r) => toEntry(r as EntryRow));
}

export async function updateEntry(
  id: string,
  patch: Partial<Omit<FinancialEntry, "id" | "clientId">>,
) {
  const { error } = await supabase.from("financial_entries").update(entryToRow(patch)).eq("id", id);
  if (error) throw error;
}

export async function deleteEntry(id: string) {
  const { error } = await supabase.from("financial_entries").delete().eq("id", id);
  if (error) throw error;
}
