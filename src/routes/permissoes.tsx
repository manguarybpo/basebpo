import { useState, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Check,
  CheckCircle2,
  CheckSquare,
  Clock,
  History,
  Paperclip,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ClientAccessPanel } from "@/components/ClientAccessPanel";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/auth-context";
import {
  fetchGovernanceUsers,
  setUserRole,
  setUserApproval,
  fetchAuditLogs,
  insertAuditLog,
  fetchAccessRequests,
  updateAccessRequestChecklist,
  reviewAccessRequest,
  type GovernanceUserRow,
  type AccessRequestRow,
  type AccessRequestChecklist,
} from "@/lib/remote";
import { roleLabel, type Role } from "@/lib/roles";
import { dateBR } from "@/lib/format";

export const Route = createFileRoute("/permissoes")({
  head: () => ({
    meta: [
      { title: "Governança & Permissões — BPO Flow" },
      {
        name: "description",
        content: "Painel de controle mestre: auditoria, checklist de aprovação e desbloqueio temporário.",
      },
    ],
  }),
  component: PermissoesPage,
});

type UiUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: "ativo" | "pendente" | "bloqueado";
  isMaster: boolean;
  tempExpiresAt?: string | undefined;
  tempReason?: string | undefined;
};

function toUiUser(row: GovernanceUserRow): UiUser {
  return {
    id: row.user_id,
    name: row.full_name || row.email,
    email: row.email,
    role: row.role,
    status: row.status === "approved" ? "ativo" : row.status === "blocked" ? "bloqueado" : "pendente",
    isMaster: row.is_master,
    tempExpiresAt: row.temp_expires_at ? row.temp_expires_at.slice(0, 10) : undefined,
    tempReason: row.temp_reason ?? undefined,
  };
}

export type AuditLogEntry = {
  id: string;
  timestamp: string;
  userEmail: string;
  action: string;
  actor: string;
  details: string;
  justification?: string | undefined;
  validUntil?: string | undefined;
};

export function PermissoesPage() {
  const { user: authUser, isMaster } = useAuth();
  const [usersList, setUsersList] = useState<UiUser[]>([]);
  const [search, setSearch] = useState("");

  // Estados de Desbloqueio Temporário
  const [tempUnlockUser, setTempUnlockUser] = useState<UiUser | null>(null);
  const [tempDate, setTempDate] = useState("2026-08-28");
  const [tempReason, setTempReason] = useState("");

  // Trilha de Auditoria (agora vinda do Supabase, compartilhada por toda a equipe)
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  // Solicitações de Acesso com Checklist — fila real de triagem (tabela access_requests),
  // preenchida pela tela pública "Solicitar Acesso" em /auth. A conta real só existe quando
  // um administrador provisiona o acesso; aprovar aqui apenas sinaliza a triagem concluída.
  const [accessRequests, setAccessRequests] = useState<AccessRequestRow[]>([]);

  const loadAccessRequests = async () => {
    try {
      const rows = await fetchAccessRequests();
      setAccessRequests(rows);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível carregar as solicitações de acesso.");
    }
  };

  const loadUsers = async () => {
    try {
      const rows = await fetchGovernanceUsers();
      setUsersList(rows.map(toUiUser));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível carregar a lista de usuários do servidor.");
    }
  };

  const loadAuditLogs = async () => {
    try {
      const rows = await fetchAuditLogs();
      setAuditLogs(
        rows.map((r) => ({
          id: r.id,
          timestamp: new Date(r.created_at).toLocaleString("pt-BR"),
          userEmail: r.target_email,
          action: r.action,
          actor: r.actor_email,
          details: r.details,
          justification: r.justification ?? undefined,
          validUntil: r.valid_until ?? undefined,
        })),
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível carregar a trilha de auditoria.");
    }
  };

  useEffect(() => {
    if (!isMaster) return;
    void loadUsers();
    void loadAuditLogs();
    void loadAccessRequests();

    // acompanha aprovações/bloqueios e novas solicitações em tempo real
    const channel = supabase
      .channel("governance-approvals")
      .on("postgres_changes", { event: "*", schema: "public", table: "user_approvals" }, () => {
        void loadUsers();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "access_requests" }, () => {
        void loadAccessRequests();
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMaster]);

  if (!isMaster) {
    return (
      <AppShell title="Acesso Restrito">
        <div className="panel flex flex-col items-center gap-3 p-12 text-center">
          <ShieldAlert className="size-10 text-destructive" />
          <h2 className="text-lg font-bold">Módulo Exclusivo para Super Administradores</h2>
          <p className="text-xs text-muted-foreground max-w-md">
            Apenas os Super Administradores têm permissão para aprovar contas, conceder desbloqueios e auditar acessos.
          </p>
          <Link to="/">
            <Button size="sm" className="mt-2">
              Voltar ao Painel Principal
            </Button>
          </Link>
        </div>
      </AppShell>
    );
  }

  // Ações de Usuário — agora persistidas no Supabase via RPC, nunca só em memória
  const handleUpdateRole = async (userId: string, role: Role) => {
    const target = usersList.find((u) => u.id === userId);
    try {
      await setUserRole(userId, role);
      await insertAuditLog({
        actorEmail: authUser?.email || "master",
        targetEmail: target?.email || "usuario",
        action: "MUDANCA_PAPEL",
        details: `Papel alterado para '${roleLabel[role]}'`,
        justification: "Revisão periódica de alçada",
      });
      await Promise.all([loadUsers(), loadAuditLogs()]);
      toast.success(`Papel alterado para "${roleLabel[role]}" com sucesso!`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível alterar o papel — nada foi salvo.");
    }
  };

  const handleToggleStatus = async (userId: string) => {
    const target = usersList.find((u) => u.id === userId);
    if (!target) return;
    const nextBackendStatus = target.status === "ativo" ? "blocked" : "approved";
    try {
      await setUserApproval(userId, nextBackendStatus);
      await insertAuditLog({
        actorEmail: authUser?.email || "master",
        targetEmail: target.email,
        action: nextBackendStatus === "approved" ? "APROVACAO" : "BLOQUEIO",
        details: nextBackendStatus === "approved" ? "Conta aprovada e ativada" : "Conta bloqueada",
        justification:
          nextBackendStatus === "approved" ? "Aprovação manual pelo Mestre" : "Bloqueio preventivo de segurança",
      });
      await Promise.all([loadUsers(), loadAuditLogs()]);
      toast.success(`Status de ${target.email} atualizado com sucesso!`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível alterar o status — nada foi salvo.");
    }
  };

  const handleConfirmTempUnlock = async () => {
    if (!tempUnlockUser || !tempReason.trim()) {
      toast.error("Informe a justificativa do desbloqueio temporário.");
      return;
    }
    try {
      await setUserApproval(tempUnlockUser.id, "approved", tempDate, tempReason);
      await insertAuditLog({
        actorEmail: authUser?.email || "master",
        targetEmail: tempUnlockUser.email,
        action: "DESBLOQUEIO_TEMP",
        details: `Desbloqueio temporário concedido até ${dateBR(tempDate)}`,
        justification: tempReason,
        validUntil: tempDate,
      });
      await Promise.all([loadUsers(), loadAuditLogs()]);
      toast.success(`Acesso temporário concedido a ${tempUnlockUser.email} até ${dateBR(tempDate)}!`);
      setTempUnlockUser(null);
      setTempReason("");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível conceder o desbloqueio temporário — nada foi salvo.");
    }
  };

  // Checklist de Solicitação (fila de triagem real — tabela access_requests)
  const handleChecklistToggle = (reqId: string, itemKey: keyof AccessRequestChecklist) => {
    const target = accessRequests.find((r) => r.id === reqId);
    if (!target) return;
    const nextChecklist = { ...target.checklist, [itemKey]: !target.checklist[itemKey] };
    setAccessRequests((prev) => prev.map((r) => (r.id === reqId ? { ...r, checklist: nextChecklist } : r)));
    updateAccessRequestChecklist(reqId, nextChecklist).catch((err) => {
      console.error("[permissoes] updateAccessRequestChecklist falhou:", err);
      toast.error("Não foi possível salvar o checklist — tente novamente.");
    });
  };

  const handleApproveRequest = async (req: AccessRequestRow) => {
    const isComplete = Object.values(req.checklist).every(Boolean);
    if (!isComplete) {
      toast.warning("Atenção: Nem todos os itens do checklist de conformidade foram marcados.");
    }

    setAccessRequests((prev) => prev.filter((r) => r.id !== req.id));

    try {
      await reviewAccessRequest(req.id, "aprovado", authUser?.id || "");
      await insertAuditLog({
        actorEmail: authUser?.email || "master",
        targetEmail: req.email,
        action: "APROVACAO",
        details: `Solicitação aprovada via Checklist de Admissão (${roleLabel[req.roleRequested]}) — a conta real será liberada assim que ${req.email} concluir o cadastro no sistema`,
        justification: "Todos os documentos e conformidades validados",
      });
      await loadAuditLogs();
    } catch (err) {
      console.error("[permissoes] reviewAccessRequest(aprovado) falhou:", err);
      toast.error("Não foi possível registrar a aprovação — tente novamente.");
      await loadAccessRequests();
      return;
    }

    toast.success(`Solicitação de ${req.name} aprovada! A conta será liberada quando ela concluir o cadastro.`);
  };

  const handleRejectRequest = async (req: AccessRequestRow) => {
    setAccessRequests((prev) => prev.filter((r) => r.id !== req.id));
    try {
      await reviewAccessRequest(req.id, "rejeitado", authUser?.id || "");
      await insertAuditLog({
        actorEmail: authUser?.email || "master",
        targetEmail: req.email,
        action: "BLOQUEIO",
        details: "Solicitação de acesso rejeitada na análise de checklist",
        justification: "Inconsistência nos documentos apresentados",
      });
      await loadAuditLogs();
    } catch (err) {
      console.error("[permissoes] reviewAccessRequest(rejeitado) falhou:", err);
      toast.error("Não foi possível registrar a rejeição — tente novamente.");
      await loadAccessRequests();
      return;
    }
    toast.info("Solicitação rejeitada.");
  };

  const filteredUsers = usersList.filter(
    (u) => u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <AppShell
      title="Governança de Acessos & Permissões"
      subtitle="Controle Mestre: Trilha de auditoria, checklist de admissão e desbloqueio temporário"
      actions={
        <Badge variant="outline" className="text-xs border-primary/40 text-primary py-1 px-3">
          <ShieldCheck className="size-3.5 mr-1" /> Painel Master Seguro
        </Badge>
      }
    >
      <Tabs defaultValue="usuarios" className="space-y-4">
        <TabsList className="bg-secondary/60 p-1">
          <TabsTrigger value="usuarios" className="text-xs font-semibold px-4">
            <Users className="size-3.5 mr-1.5" /> Contas & Permissões ({usersList.length})
          </TabsTrigger>
          <TabsTrigger value="solicitacoes" className="text-xs font-semibold px-4">
            <CheckSquare className="size-3.5 mr-1.5" /> Solicitações com Checklist ({accessRequests.length})
          </TabsTrigger>
          <TabsTrigger value="auditoria" className="text-xs font-semibold px-4">
            <History className="size-3.5 mr-1.5" /> Trilha de Auditoria ({auditLogs.length})
          </TabsTrigger>
          <TabsTrigger value="clientes" className="text-xs font-semibold px-4">
            <Shield className="size-3.5 mr-1.5" /> Liberação de Clientes
          </TabsTrigger>
        </TabsList>

        {/* ABA 1: CONTAS E DESBLOQUEIO TEMPORÁRIO */}
        <TabsContent value="usuarios" className="space-y-4">
          <div className="panel p-4 flex items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome ou e-mail..."
                className="pl-8 text-xs h-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Badge variant="outline" className="text-xs">
              {filteredUsers.length} Contas Registradas
            </Badge>
          </div>

          <div className="panel overflow-x-auto border border-border">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-secondary/30 text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Usuário</th>
                  <th className="px-4 py-3">E-mail</th>
                  <th className="px-4 py-3">Papel</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-right">Ações de Governança</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredUsers.map((u) => {
                  const isTemp = u.status === "ativo" && !!u.tempExpiresAt;

                  return (
                    <tr key={u.id} className="hover:bg-secondary/30 transition-colors">
                      <td className="px-4 py-3 font-medium flex items-center gap-2">
                        <span>{u.name}</span>
                        {u.isMaster && (
                          <Badge
                            variant="outline"
                            className="text-[9px] border-amber-500/40 text-amber-500 bg-amber-500/10"
                          >
                            Mestre
                          </Badge>
                        )}
                      </td>
                      <td className="num px-4 py-3 text-xs text-muted-foreground">{u.email}</td>
                      <td className="px-4 py-3">
                        <Select
                          value={u.role}
                          disabled={u.isMaster}
                          onValueChange={(v) => void handleUpdateRole(u.id, v as Role)}
                        >
                          <SelectTrigger className="h-8 w-36 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="admin">Administrador</SelectItem>
                            <SelectItem value="bpo">Operador BPO</SelectItem>
                            <SelectItem value="cliente">Cliente</SelectItem>
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {isTemp ? (
                          <Badge className="bg-purple-500/15 text-purple-600 border border-purple-500/30 text-[10px] gap-1">
                            <Clock className="size-3" /> Até {dateBR(u.tempExpiresAt!)}
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className={`text-[10px] ${
                              u.status === "ativo"
                                ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                                : u.status === "pendente"
                                  ? "bg-amber-500/10 text-amber-600 border-amber-500/30"
                                  : "bg-destructive/10 text-destructive border-destructive/30"
                            }`}
                          >
                            {u.status === "ativo" ? "Ativo" : u.status === "pendente" ? "Pendente" : "Bloqueado"}
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right space-x-1.5">
                        {!u.isMaster ? (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs gap-1 border-purple-500/30 text-purple-600 hover:bg-purple-500/10"
                              onClick={() => {
                                setTempUnlockUser(u);
                                setTempReason("");
                              }}
                              title="Conceder acesso temporário com data de expiração"
                            >
                              <Clock className="size-3.5" /> Acesso Temp.
                            </Button>

                            <Button
                              size="sm"
                              variant={u.status === "ativo" ? "ghost" : "default"}
                              className={`h-8 text-xs ${u.status === "ativo" ? "text-destructive hover:bg-destructive/10" : ""}`}
                              onClick={() => void handleToggleStatus(u.id)}
                            >
                              {u.status === "ativo" ? "Bloquear" : "Aprovar"}
                            </Button>
                          </>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">Super Administrador</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </TabsContent>

        {/* ABA 2: SOLICITAÇÕES COM CHECKLIST E ANEXOS */}
        <TabsContent value="solicitacoes" className="space-y-4">
          {accessRequests.length === 0 ? (
            <div className="panel p-12 text-center text-xs text-muted-foreground">
              <CheckCircle2 className="mx-auto size-8 text-emerald-500 mb-2" />
              <p className="font-semibold text-foreground text-sm">Nenhuma solicitação pendente de análise.</p>
            </div>
          ) : (
            accessRequests.map((req) => (
              <div key={req.id} className="panel p-6 space-y-5 border border-border bg-card">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                  <div>
                    <span className="text-[11px] font-semibold text-amber-500 uppercase tracking-wider">
                      Solicitação de Acesso em Análise
                    </span>
                    <h3 className="text-lg font-bold text-foreground mt-0.5">{req.name}</h3>
                    <p className="text-xs text-muted-foreground">
                      {req.email} · Papel Solicitado:{" "}
                      <strong className="text-foreground">{roleLabel[req.roleRequested]}</strong> · Enviado em{" "}
                      {req.submittedAt}
                    </p>
                  </div>
                  <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/30">
                    Aguardando Checklist Mestre
                  </Badge>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-semibold uppercase text-muted-foreground">
                    Documentos Anexados pelo Solicitante:
                  </Label>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {req.documents.map((doc, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-border bg-secondary/30 p-2.5 flex items-center justify-between text-xs"
                      >
                        <span className="flex items-center gap-2 truncate font-medium">
                          <Paperclip className="size-3.5 text-primary shrink-0" />
                          <span className="truncate">{doc}</span>
                        </span>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 px-1.5 text-xs text-primary"
                          onClick={() => toast.info(`Visualizando ${doc}`)}
                        >
                          Abrir
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-secondary/20 p-4 space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                    <CheckSquare className="size-4 text-primary" /> Checklist de Admissão e Segurança
                  </p>
                  <div className="grid gap-2.5 sm:grid-cols-2 text-xs">
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={req.checklist.docValidated}
                        onChange={() => handleChecklistToggle(req.id, "docValidated")}
                        className="size-4 rounded border-border text-primary"
                      />
                      <span>1. Identidade e CPF/CNPJ Validados</span>
                    </label>
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={req.checklist.ndaSigned}
                        onChange={() => handleChecklistToggle(req.id, "ndaSigned")}
                        className="size-4 rounded border-border text-primary"
                      />
                      <span>2. Termo de Sigilo e Confidencialidade (NDA) Assinado</span>
                    </label>
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={req.checklist.companyLinkVerified}
                        onChange={() => handleChecklistToggle(req.id, "companyLinkVerified")}
                        className="size-4 rounded border-border text-primary"
                      />
                      <span>3. Vínculo Empregatício / Contrato Confirmado</span>
                    </label>
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={req.checklist.trainingCompleted}
                        onChange={() => handleChecklistToggle(req.id, "trainingCompleted")}
                        className="size-4 rounded border-border text-primary"
                      />
                      <span>4. Treinamento de Políticas de BPO Concluído</span>
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <Button
                    variant="outline"
                    className="text-xs text-destructive border-destructive/30 hover:bg-destructive/10"
                    onClick={() => void handleRejectRequest(req)}
                  >
                    Rejeitar Solicitação
                  </Button>

                  <Button
                    className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                    onClick={() => void handleApproveRequest(req)}
                  >
                    <Check className="size-4 mr-1" /> Aprovar e Liberar Conta Definitiva
                  </Button>
                </div>
              </div>
            ))
          )}
        </TabsContent>

        {/* ABA 3: TRILHA DE AUDITORIA (LOGS CRONOLÓGICOS, COMPARTILHADA POR TODA A EQUIPE) */}
        <TabsContent value="auditoria" className="space-y-4">
          <div className="panel p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-bold text-foreground">Trilha de Auditoria & Governança</h3>
                <p className="text-xs text-muted-foreground">
                  Registro imutável de todas as ações de permissões, papéis e bloqueios
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {auditLogs.map((log) => (
                <div key={log.id} className="rounded-xl border border-border bg-secondary/30 p-4 text-xs space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-medium">
                      <Badge
                        variant="outline"
                        className={`text-[10px] ${
                          log.action === "APROVACAO"
                            ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                            : log.action === "DESBLOQUEIO_TEMP"
                              ? "bg-purple-500/10 text-purple-600 border-purple-500/30"
                              : log.action === "MUDANCA_PAPEL"
                                ? "bg-sky-500/10 text-sky-600 border-sky-500/30"
                                : "bg-destructive/10 text-destructive border-destructive/30"
                        }`}
                      >
                        {log.action}
                      </Badge>
                      <span className="font-bold text-foreground">{log.userEmail}</span>
                    </div>
                    <span className="num text-muted-foreground font-mono text-[11px]">{log.timestamp}</span>
                  </div>

                  <p className="text-foreground text-sm font-medium pt-0.5">{log.details}</p>
                  <p className="text-muted-foreground">
                    Responsável: <strong className="text-foreground">{log.actor}</strong>
                    {log.justification ? ` · Motivo: "${log.justification}"` : ""}
                  </p>
                </div>
              ))}
              {auditLogs.length === 0 && (
                <p className="text-center text-xs text-muted-foreground py-6">Nenhum registro de auditoria ainda.</p>
              )}
            </div>
          </div>
        </TabsContent>

        {/* ABA 4: LIBERAÇÃO DE CLIENTES */}
        <TabsContent value="clientes">
          <ClientAccessPanel />
        </TabsContent>
      </Tabs>

      {/* MODAL DE DESBLOQUEIO TEMPORÁRIO */}
      <Dialog open={!!tempUnlockUser} onOpenChange={(open) => !open && setTempUnlockUser(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Clock className="size-5 text-purple-500" /> Desbloqueio Temporário
            </DialogTitle>
            <DialogDescription>
              Conceda acesso temporário a <strong>{tempUnlockUser?.email}</strong> com expiração automática.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Data Limite de Expiração *</Label>
              <Input type="date" value={tempDate} onChange={(e) => setTempDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Justificativa Obrigatória *</Label>
              <Textarea
                placeholder="Ex: Acesso concedido para auditoria de balanço ou fechamento fiscal."
                rows={3}
                value={tempReason}
                onChange={(e) => setTempReason(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTempUnlockUser(null)}>
              Cancelar
            </Button>
            <Button
              onClick={() => void handleConfirmTempUnlock()}
              className="bg-purple-600 hover:bg-purple-700 text-white font-bold"
            >
              Confirmar Desbloqueio
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
