import { supabase } from "@/integrations/supabase/client";
import { clients as mockClients, type Client, type ClientKind } from "@/lib/mock-data";
import type { SegmentId } from "@/lib/segments";
import type { Obligation, ObligationDoc, Task, TaskColumn } from "@/lib/operacoes";
import type { Address, Category, CostCenter, Party, PartyRole, PersonKind } from "@/lib/cadastros";
import type { InventoryItem, MovableAsset, Property, PropertyExpense } from "@/routes/imoveis";
import type { BoletoItem } from "@/routes/boletos";
import type { Role } from "@/lib/roles";
import type { FinancialEntry } from "@/routes/lancamentos";
import type { ClientBankAccount } from "@/routes/conciliacao";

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
    const { data, error } = await supabase
      .from("clients")
      .select("*")
      .eq("active", true)
      .order("name");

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
  const { error } = await supabase
    .from("client_access")
    .insert({ user_id: userId, client_id: clientId });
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

/** Converte erros técnicos do banco em mensagens claras em português. */
export function friendlyRemoteError(error: unknown, fallback: string): Error {
  const raw =
    typeof error === "string"
      ? error
      : ((error as { message?: string; details?: string } | null)?.message ??
        (error as { details?: string } | null)?.details ??
        "");
  const msg = raw.toLowerCase();

  if (msg.includes("not authorized")) {
    return new Error("Ação permitida apenas para as contas mestre (Super Administradores).");
  }
  if (
    msg.includes("permission denied") ||
    msg.includes("row-level security") ||
    msg.includes("violates row-level")
  ) {
    return new Error(
      "Você não tem permissão para esta operação. Verifique se sua conta está aprovada e não bloqueada.",
    );
  }
  if (msg.includes("jwt") || msg.includes("invalid token") || msg.includes("session")) {
    return new Error("Sua sessão expirou. Entre novamente para continuar.");
  }
  if (msg.includes("invalid status")) {
    return new Error("Status inválido. Use pendente, aprovado ou bloqueado.");
  }
  if (msg.includes("failed to fetch") || msg.includes("networkerror")) {
    return new Error("Falha de conexão com o servidor. Verifique sua internet e tente de novo.");
  }
  return new Error(raw ? `${fallback} (${raw})` : fallback);
}

export async function fetchGovernanceUsers(): Promise<GovernanceUserRow[]> {
  const { data, error } = await supabase.rpc("list_governance_users");
  if (error) throw friendlyRemoteError(error, "Não foi possível carregar a lista de usuários.");
  return (data ?? []) as GovernanceUserRow[];
}

export async function setUserRole(userId: string, role: Role): Promise<void> {
  const { error } = await supabase.rpc("set_user_role", { _user_id: userId, _role: role });
  if (error) throw friendlyRemoteError(error, "Não foi possível alterar o papel do usuário.");
}

export async function setUserApproval(
  userId: string,
  status: "pending" | "approved" | "blocked",
  tempExpiresAt?: string,
  tempReason?: string,
): Promise<void> {
  const args: {
    _user_id: string;
    _status: string;
    _temp_expires_at?: string;
    _temp_reason?: string;
  } = {
    _user_id: userId,
    _status: status,
  };
  if (tempExpiresAt) args._temp_expires_at = new Date(`${tempExpiresAt}T23:59:59`).toISOString();
  if (tempReason) args._temp_reason = tempReason;
  const { error } = await supabase.rpc("set_user_approval", args);
  if (error) throw friendlyRemoteError(error, "Não foi possível atualizar o status do usuário.");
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
    .limit(500);
  if (error) throw friendlyRemoteError(error, "Não foi possível carregar a trilha de auditoria.");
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
  if (error)
    throw friendlyRemoteError(error, "Não foi possível registrar a ação na trilha de auditoria.");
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
  client_approved_at: string | null;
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
    ...(row.client_approved_at ? { clientApprovedAt: row.client_approved_at } : {}),
  };
}

export async function fetchObligations(): Promise<Obligation[]> {
  try {
    const { data, error } = await supabase.from("obligations").select("*").order("due");
    if (error) throw error;
    return (data ?? []).map((r) => toObligation(r as unknown as ObligationRow));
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
  return toObligation(data as unknown as ObligationRow);
}

export async function updateObligation(
  id: string,
  patch: {
    status?: string;
    docs?: ObligationDoc[];
    visible_to_client?: boolean;
    client_approved_at?: string | null;
    client_approved_by?: string | null;
  },
) {
  const { error } = await supabase
    .from("obligations")
    .update(patch as never)
    .eq("id", id);
  if (error) throw friendlyRemoteError(error, "Não foi possível atualizar a obrigação.");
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

/* ---------- Lançamentos Financeiros ---------- */

type FinancialEntryRow = {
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

export function toFinancialEntry(row: FinancialEntryRow): FinancialEntry {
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

export async function fetchFinancialEntries(clientId: string): Promise<FinancialEntry[]> {
  try {
    const { data, error } = await supabase
      .from("financial_entries")
      .select("*")
      .eq("client_id", clientId)
      .order("due");
    if (error) throw error;
    return (data ?? []).map((r) => toFinancialEntry(r as FinancialEntryRow));
  } catch {
    return [];
  }
}

export async function insertFinancialEntry(e: Omit<FinancialEntry, "id">): Promise<FinancialEntry> {
  const { data, error } = await supabase
    .from("financial_entries")
    .insert({
      client_id: e.clientId,
      type: e.type,
      description: e.description,
      counterparty: e.counterparty,
      category: e.category,
      cost_center: e.costCenter,
      due: e.due || null,
      amount: e.amount,
      status: e.status,
      is_reconciled: e.isReconciled,
      reconciled_account: e.reconciledAccount ?? null,
      reconciled_date: e.reconciledDate ?? null,
      account_id: e.accountId ?? null,
      receipts: e.receipts ?? [],
      attachment: e.attachment ?? null,
      installment: e.installment ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return toFinancialEntry(data as FinancialEntryRow);
}

export async function updateFinancialEntry(
  id: string,
  patch: Partial<{
    type: FinancialEntry["type"];
    description: string;
    counterparty: string;
    category: string;
    cost_center: string;
    due: string | null;
    amount: number;
    status: FinancialEntry["status"];
    is_reconciled: boolean;
    reconciled_account: string | null;
    reconciled_date: string | null;
    account_id: string | null;
    receipts: string[];
    attachment: string | null;
    installment: string | null;
  }>,
): Promise<void> {
  const { error } = await supabase.from("financial_entries").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteFinancialEntry(id: string): Promise<void> {
  const { error } = await supabase.from("financial_entries").delete().eq("id", id);
  if (error) throw error;
}

/* ---------- Contas Bancárias ---------- */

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

export function toBankAccount(row: BankAccountRow): ClientBankAccount {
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
  patch: Partial<{
    bank_name: string;
    type: ClientBankAccount["type"];
    code: string;
    agency: string;
    account: string;
    initial_balance: number;
  }>,
): Promise<void> {
  const { error } = await supabase.from("bank_accounts").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteBankAccount(id: string): Promise<void> {
  const { error } = await supabase.from("bank_accounts").delete().eq("id", id);
  if (error) throw error;
}

/* ---------- Tarefas (Agenda do operador) ---------- */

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

export function toTask(row: TaskRow): Task {
  return {
    id: row.id,
    clientId: row.client_id,
    title: row.title,
    column: row.column_id as TaskColumn,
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

export async function updateTaskColumn(id: string, column: TaskColumn): Promise<void> {
  const { error } = await supabase.from("tasks").update({ column_id: column }).eq("id", id);
  if (error) throw error;
}

/* ---------- Cadastros: Parceiros (Clientes/Fornecedores) ---------- */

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

export function toParty(row: PartyRow): Party {
  return {
    id: row.id,
    clientId: row.client_id,
    role: row.role as PartyRole,
    kind: row.kind as PersonKind,
    name: row.name,
    tradeName: row.trade_name || undefined,
    doc: row.doc,
    ie: row.ie || undefined,
    email: row.email,
    phone: row.phone,
    photo: row.photo || undefined,
    address: (row.address as Address) ?? emptyAddress,
    active: row.active,
    note: row.note || undefined,
  };
}

function partyToInsertRow(p: Omit<Party, "id">) {
  return {
    client_id: p.clientId,
    role: p.role,
    kind: p.kind,
    name: p.name,
    trade_name: p.tradeName ?? "",
    doc: p.doc,
    ie: p.ie ?? "",
    email: p.email,
    phone: p.phone,
    photo: p.photo ?? "",
    address: p.address,
    active: p.active,
    note: p.note ?? "",
  };
}

export async function fetchParties(): Promise<Party[]> {
  try {
    const { data, error } = await supabase.from("parties").select("*").order("name");
    if (error) throw error;
    return (data ?? []).map((r) => toParty(r as PartyRow));
  } catch {
    return [];
  }
}

export async function insertParty(p: Omit<Party, "id">): Promise<Party> {
  const { data, error } = await supabase
    .from("parties")
    .insert(partyToInsertRow(p))
    .select()
    .single();
  if (error) throw error;
  return toParty(data as PartyRow);
}

export async function insertParties(rows: Array<Omit<Party, "id">>): Promise<Party[]> {
  if (rows.length === 0) return [];
  const { data, error } = await supabase
    .from("parties")
    .insert(rows.map(partyToInsertRow))
    .select();
  if (error) throw error;
  return (data ?? []).map((r) => toParty(r as PartyRow));
}

/* ---------- Cadastros: Categorias (Plano de contas) ---------- */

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

export function toCategory(row: CategoryRow): Category {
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

function categoryToInsertRow(c: Omit<Category, "id">) {
  return {
    client_id: c.clientId,
    code: c.code,
    name: c.name,
    type: c.type,
    group_name: c.group,
    parent: c.parent,
    dre_line: c.dreLine,
    active: c.active,
  };
}

export async function fetchCategories(): Promise<Category[]> {
  try {
    const { data, error } = await supabase.from("categories").select("*").order("code");
    if (error) throw error;
    return (data ?? []).map((r) => toCategory(r as CategoryRow));
  } catch {
    return [];
  }
}

export async function insertCategory(c: Omit<Category, "id">): Promise<Category> {
  const { data, error } = await supabase
    .from("categories")
    .insert(categoryToInsertRow(c))
    .select()
    .single();
  if (error) throw error;
  return toCategory(data as CategoryRow);
}

export async function insertCategories(rows: Array<Omit<Category, "id">>): Promise<Category[]> {
  if (rows.length === 0) return [];
  const { data, error } = await supabase
    .from("categories")
    .insert(rows.map(categoryToInsertRow))
    .select();
  if (error) throw error;
  return (data ?? []).map((r) => toCategory(r as CategoryRow));
}

/* ---------- Cadastros: Centros de Custo ---------- */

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

export function toCostCenter(row: CostCenterRow): CostCenter {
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

function costCenterToInsertRow(c: Omit<CostCenter, "id">) {
  return {
    client_id: c.clientId,
    code: c.code,
    name: c.name,
    kind: c.kind,
    hectares: c.hectares,
    criteria: c.criteria,
    active: c.active,
  };
}

export async function fetchCostCenters(): Promise<CostCenter[]> {
  try {
    const { data, error } = await supabase.from("cost_centers").select("*").order("code");
    if (error) throw error;
    return (data ?? []).map((r) => toCostCenter(r as CostCenterRow));
  } catch {
    return [];
  }
}

export async function insertCostCenter(c: Omit<CostCenter, "id">): Promise<CostCenter> {
  const { data, error } = await supabase
    .from("cost_centers")
    .insert(costCenterToInsertRow(c))
    .select()
    .single();
  if (error) throw error;
  return toCostCenter(data as CostCenterRow);
}

export async function insertCostCenters(
  rows: Array<Omit<CostCenter, "id">>,
): Promise<CostCenter[]> {
  if (rows.length === 0) return [];
  const { data, error } = await supabase
    .from("cost_centers")
    .insert(rows.map(costCenterToInsertRow))
    .select();
  if (error) throw error;
  return (data ?? []).map((r) => toCostCenter(r as CostCenterRow));
}

/* ---------- Imóveis: Propriedades ---------- */

type PropertyRow = {
  id: string;
  client_id: string;
  name: string;
  type: string;
  usage: string;
  city: string;
  address: string;
  area: number;
  market_value: number;
};

type PropertyExpenseRow = {
  id: string;
  property_id: string;
  client_id: string;
  description: string;
  category: string;
  amount: number;
  frequency: string;
  due_day: number;
  is_split: boolean;
};

export function toPropertyExpense(row: PropertyExpenseRow): PropertyExpense {
  return {
    id: row.id,
    description: row.description,
    category: row.category,
    amount: Number(row.amount || 0),
    frequency: row.frequency as PropertyExpense["frequency"],
    dueDay: row.due_day,
    isSplit: row.is_split,
  };
}

function toProperty(row: PropertyRow, expenses: PropertyExpense[]): Property {
  return {
    id: row.id,
    clientId: row.client_id,
    name: row.name,
    type: row.type as Property["type"],
    usage: row.usage as Property["usage"],
    city: row.city,
    address: row.address,
    area: Number(row.area || 0),
    marketValue: Number(row.market_value || 0),
    expenses,
  };
}

export async function fetchProperties(clientId: string): Promise<Property[]> {
  try {
    const [{ data: props, error: propsError }, { data: exps, error: expsError }] =
      await Promise.all([
        supabase.from("properties").select("*").eq("client_id", clientId).order("name"),
        supabase.from("property_expenses").select("*").eq("client_id", clientId).order("due_day"),
      ]);
    if (propsError) throw propsError;
    if (expsError) throw expsError;

    const expensesByProperty = new Map<string, PropertyExpense[]>();
    (exps ?? []).forEach((r) => {
      const row = r as PropertyExpenseRow;
      const list = expensesByProperty.get(row.property_id) ?? [];
      list.push(toPropertyExpense(row));
      expensesByProperty.set(row.property_id, list);
    });

    return (props ?? []).map((r) => {
      const row = r as PropertyRow;
      return toProperty(row, expensesByProperty.get(row.id) ?? []);
    });
  } catch (err) {
    console.error("[remote] fetchProperties falhou:", err);
    return [];
  }
}

export async function insertProperty(p: Omit<Property, "id" | "expenses">): Promise<Property> {
  const { data, error } = await supabase
    .from("properties")
    .insert({
      client_id: p.clientId,
      name: p.name,
      type: p.type,
      usage: p.usage,
      city: p.city,
      address: p.address,
      area: p.area,
      market_value: p.marketValue,
    })
    .select()
    .single();
  if (error) throw error;
  return toProperty(data as PropertyRow, []);
}

export async function updateProperty(
  id: string,
  patch: Partial<{
    name: string;
    type: Property["type"];
    usage: Property["usage"];
    city: string;
    address: string;
    area: number;
    market_value: number;
  }>,
): Promise<void> {
  const { error } = await supabase.from("properties").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteProperty(id: string): Promise<void> {
  const { error } = await supabase.from("properties").delete().eq("id", id);
  if (error) throw error;
}

export async function insertPropertyExpense(
  propertyId: string,
  clientId: string,
  exp: Omit<PropertyExpense, "id">,
): Promise<PropertyExpense> {
  const { data, error } = await supabase
    .from("property_expenses")
    .insert({
      property_id: propertyId,
      client_id: clientId,
      description: exp.description,
      category: exp.category,
      amount: exp.amount,
      frequency: exp.frequency,
      due_day: exp.dueDay,
      is_split: exp.isSplit ?? false,
    })
    .select()
    .single();
  if (error) throw error;
  return toPropertyExpense(data as PropertyExpenseRow);
}

export async function updatePropertyExpense(
  id: string,
  patch: Partial<{
    description: string;
    category: string;
    amount: number;
    frequency: PropertyExpense["frequency"];
    due_day: number;
    is_split: boolean;
  }>,
): Promise<void> {
  const { error } = await supabase.from("property_expenses").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deletePropertyExpense(id: string): Promise<void> {
  const { error } = await supabase.from("property_expenses").delete().eq("id", id);
  if (error) throw error;
}

export type PropertyAgendaEvent = {
  id: string;
  propertyId: string;
  propertyName: string;
  description: string;
  category: string;
  amount: number;
  dueDay: number;
  date: string;
};

/** Agenda de vencimentos dos imóveis (usada pelo Calendário Financeiro).
 * Despesas já rateadas (is_split) são excluídas — a parcela própria já
 * aparece como Lançamento/Obrigação, evitando somar o valor em dobro. */
export async function fetchPropertyAgenda(clientId: string): Promise<PropertyAgendaEvent[]> {
  try {
    const { data, error } = await supabase
      .from("property_expenses")
      .select("*, properties!inner(name)")
      .eq("client_id", clientId)
      .eq("is_split", false);
    if (error) throw error;
    const now = new Date();
    const yearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    return (data ?? []).map((r) => {
      const row = r as PropertyExpenseRow & { properties: { name: string } };
      return {
        id: row.id,
        propertyId: row.property_id,
        propertyName: row.properties.name,
        description: row.description,
        category: row.category,
        amount: Number(row.amount || 0),
        dueDay: row.due_day,
        date: `${yearMonth}-${String(row.due_day || 15).padStart(2, "0")}`,
      };
    });
  } catch (err) {
    console.error("[remote] fetchPropertyAgenda falhou:", err);
    return [];
  }
}

/* ---------- Imóveis: Bens Móveis ---------- */

type MovableAssetRow = {
  id: string;
  client_id: string;
  name: string;
  category: string;
  tag: string;
  acquisition_date: string;
  value: number;
  status: string;
};

export function toMovableAsset(row: MovableAssetRow): MovableAsset {
  return {
    id: row.id,
    clientId: row.client_id,
    name: row.name,
    category: row.category as MovableAsset["category"],
    tag: row.tag,
    acquisitionDate: row.acquisition_date,
    value: Number(row.value || 0),
    status: row.status as MovableAsset["status"],
  };
}

export async function fetchMovableAssets(clientId: string): Promise<MovableAsset[]> {
  try {
    const { data, error } = await supabase
      .from("movable_assets")
      .select("*")
      .eq("client_id", clientId)
      .order("name");
    if (error) throw error;
    return (data ?? []).map((r) => toMovableAsset(r as MovableAssetRow));
  } catch {
    return [];
  }
}

export async function insertMovableAsset(m: Omit<MovableAsset, "id">): Promise<MovableAsset> {
  const { data, error } = await supabase
    .from("movable_assets")
    .insert({
      client_id: m.clientId,
      name: m.name,
      category: m.category,
      tag: m.tag,
      acquisition_date: m.acquisitionDate,
      value: m.value,
      status: m.status,
    })
    .select()
    .single();
  if (error) throw error;
  return toMovableAsset(data as MovableAssetRow);
}

export async function updateMovableAsset(
  id: string,
  patch: Partial<{
    name: string;
    category: MovableAsset["category"];
    tag: string;
    value: number;
    status: MovableAsset["status"];
  }>,
): Promise<void> {
  const { error } = await supabase.from("movable_assets").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteMovableAsset(id: string): Promise<void> {
  const { error } = await supabase.from("movable_assets").delete().eq("id", id);
  if (error) throw error;
}

/* ---------- Imóveis: Estoque ---------- */

type InventoryItemRow = {
  id: string;
  client_id: string;
  sku: string;
  name: string;
  category: string;
  qty: number;
  min_qty: number;
  unit: string;
  unit_cost: number;
};

export function toInventoryItem(row: InventoryItemRow): InventoryItem {
  return {
    id: row.id,
    clientId: row.client_id,
    sku: row.sku,
    name: row.name,
    category: row.category,
    qty: Number(row.qty || 0),
    minQty: Number(row.min_qty || 0),
    unit: row.unit,
    unitCost: Number(row.unit_cost || 0),
  };
}

export async function fetchInventoryItems(clientId: string): Promise<InventoryItem[]> {
  try {
    const { data, error } = await supabase
      .from("inventory_items")
      .select("*")
      .eq("client_id", clientId)
      .order("name");
    if (error) throw error;
    return (data ?? []).map((r) => toInventoryItem(r as InventoryItemRow));
  } catch {
    return [];
  }
}

export async function insertInventoryItem(i: Omit<InventoryItem, "id">): Promise<InventoryItem> {
  const { data, error } = await supabase
    .from("inventory_items")
    .insert({
      client_id: i.clientId,
      sku: i.sku,
      name: i.name,
      category: i.category,
      qty: i.qty,
      min_qty: i.minQty,
      unit: i.unit,
      unit_cost: i.unitCost,
    })
    .select()
    .single();
  if (error) throw error;
  return toInventoryItem(data as InventoryItemRow);
}

export async function updateInventoryItem(
  id: string,
  patch: Partial<{ sku: string; name: string; qty: number; unit_cost: number }>,
): Promise<void> {
  const { error } = await supabase.from("inventory_items").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteInventoryItem(id: string): Promise<void> {
  const { error } = await supabase.from("inventory_items").delete().eq("id", id);
  if (error) throw error;
}

/* ---------- Boletos ---------- */

type BoletoRow = {
  id: string;
  client_id: string;
  bank: string;
  payee: string;
  digitable: string;
  due: string | null;
  amount: number;
  status: string;
  file: string | null;
  property_name: string | null;
};

export function toBoleto(row: BoletoRow): BoletoItem {
  return {
    id: row.id,
    clientId: row.client_id,
    bank: row.bank,
    payee: row.payee,
    digitable: row.digitable,
    due: row.due ?? "",
    amount: Number(row.amount || 0),
    status: row.status as BoletoItem["status"],
    file: row.file ?? undefined,
    propertyName: row.property_name ?? undefined,
  };
}

export async function fetchBoletos(clientId: string): Promise<BoletoItem[]> {
  try {
    const { data, error } = await supabase
      .from("boletos")
      .select("*")
      .eq("client_id", clientId)
      .order("due");
    if (error) throw error;
    return (data ?? []).map((r) => toBoleto(r as BoletoRow));
  } catch {
    return [];
  }
}

export async function insertBoleto(b: Omit<BoletoItem, "id">): Promise<BoletoItem> {
  const { data, error } = await supabase
    .from("boletos")
    .insert({
      client_id: b.clientId,
      bank: b.bank,
      payee: b.payee,
      digitable: b.digitable,
      due: b.due || null,
      amount: b.amount,
      status: b.status,
      file: b.file ?? null,
      property_name: b.propertyName ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return toBoleto(data as BoletoRow);
}

export async function updateBoleto(
  id: string,
  patch: Partial<{
    bank: string;
    payee: string;
    digitable: string;
    due: string | null;
    amount: number;
    status: BoletoItem["status"];
    file: string | null;
    property_name: string | null;
  }>,
): Promise<void> {
  const { error } = await supabase.from("boletos").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteBoleto(id: string): Promise<void> {
  const { error } = await supabase.from("boletos").delete().eq("id", id);
  if (error) throw error;
}

/* ---------- Solicitações de Acesso (tela pública "Solicitar Acesso" em /auth) ---------- */

export type AccessRequestChecklist = {
  docValidated: boolean;
  ndaSigned: boolean;
  companyLinkVerified: boolean;
  trainingCompleted: boolean;
};

export type AccessRequestRow = {
  id: string;
  name: string;
  email: string;
  roleRequested: Role;
  submittedAt: string;
  documents: string[];
  checklist: AccessRequestChecklist;
  status: "pendente" | "aprovado" | "rejeitado";
};

type RawAccessRequest = {
  id: string;
  name: string;
  email: string;
  role_requested: string;
  documents: unknown;
  checklist: unknown;
  status: string;
  created_at: string;
};

function toAccessRequest(row: RawAccessRequest): AccessRequestRow {
  const checklist = (row.checklist ?? {}) as Partial<AccessRequestChecklist>;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    roleRequested: (row.role_requested as Role) || "bpo",
    submittedAt: new Date(row.created_at).toLocaleString("pt-BR"),
    documents: Array.isArray(row.documents) ? (row.documents as string[]) : [],
    checklist: {
      docValidated: Boolean(checklist.docValidated),
      ndaSigned: Boolean(checklist.ndaSigned),
      companyLinkVerified: Boolean(checklist.companyLinkVerified),
      trainingCompleted: Boolean(checklist.trainingCompleted),
    },
    status: (row.status as AccessRequestRow["status"]) || "pendente",
  };
}

/** Envio público — chamado por visitantes sem conta na tela "Solicitar Acesso". */
export async function insertAccessRequest(name: string, email: string): Promise<void> {
  const { error } = await supabase.from("access_requests").insert({ name, email });
  if (error) throw error;
}

/** Fila de revisão — visível apenas ao Mestre (RLS restringe a leitura). */
export async function fetchAccessRequests(): Promise<AccessRequestRow[]> {
  try {
    const { data, error } = await supabase
      .from("access_requests")
      .select("*")
      .eq("status", "pendente")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((r) => toAccessRequest(r as RawAccessRequest));
  } catch (err) {
    console.error("[remote] fetchAccessRequests falhou:", err);
    return [];
  }
}

export async function updateAccessRequestChecklist(
  id: string,
  checklist: AccessRequestChecklist,
): Promise<void> {
  const { error } = await supabase.from("access_requests").update({ checklist }).eq("id", id);
  if (error) throw error;
}

export async function reviewAccessRequest(
  id: string,
  status: "aprovado" | "rejeitado",
  reviewerId: string,
): Promise<void> {
  const { error } = await supabase
    .from("access_requests")
    .update({ status, reviewed_by: reviewerId, reviewed_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}
