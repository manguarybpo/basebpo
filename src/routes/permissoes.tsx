import { useState, useEffect, useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  CheckSquare,
  Clock,
  Download,
  FileCheck,
  FileText,
  History,
  Lock,
  Paperclip,
  Plus,
  RotateCcw,
  Search,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Unlock,
  UserCheck,
  UserPlus,
  Users,
  XCircle,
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { ClientAccessPanel } from "@/components/ClientAccessPanel";
import { useAuth, MASTER_EMAILS } from "@/context/auth-context";
import { fetchUsersWithRoles, type AccessUser } from "@/lib/remote";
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

export type AuditLogEntry = {
  id: string;
  timestamp: string;
  userEmail: string;
  action: "APROVACAO" | "BLOQUEIO" | "DESBLOQUEIO_TEMP" | "MUDANCA_PAPEL" | "CRIACAO";
  actor: string;
  details: string;
  justification?: string;
  validUntil?: string;
};

export type AccessRequestPackage = {
  id: string;
  name: string;
  email: string;
  roleRequested: Role;
  submittedAt: string;
  documents: string[];
  checklist: {
    docValidated: boolean;
    ndaSigned: boolean;
    companyLinkVerified: boolean;
    trainingCompleted: boolean;
  };
  status: "pendente" | "aprovado" | "rejeitado";
};

export function PermissoesPage() {
  const { user: authUser, isMaster } = useAuth();
  const [usersList, setUsersList] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [modalCreateOpen, setModalCreateOpen] = useState(false);

  // Estados de Desbloqueio Temporário
  const [tempUnlockUser, setTempUnlockUser] = useState<any | null>(null);
  const [tempDate, setTempDate] = useState("2026-08-28");
  const [tempReason, setTempReason] = useState("");

  // Trilha de Auditoria (Logs Persistentes)
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem("agrobpo:audit_logs");
      return saved
        ? JSON.parse(saved)
        : [
            {
              id: "log-1",
              timestamp: "20/08/2026 08:00",
              userEmail: "marina@bpoflow.com.br",
              action: "APROVACAO",
              actor: "Iago Carvalho Pereira (Master)",
              details: "Conta aprovada e liberada com papel de Operador BPO",
              justification: "Contratação de novo operador para carteira de clientes",
            },
            {
              id: "log-2",
              timestamp: "19/08/2026 15:30",
              userEmail: "solicitante@empresa.com",
              action: "MUDANCA_PAPEL",
              actor: "Iago Carvalho Pereira (Master)",
              details: "Papel atualizado de 'cliente' para 'bpo'",
              justification: "Promoção de analista para atendimento direto",
            },
          ];
    } catch {
      return [];
    }
  });

  // Solicitações de Acesso com Checklist
  const [accessRequests, setAccessRequests] = useState<AccessRequestPackage[]>([
    {
      id: "req-1",
      name: "Lucas Menezes",
      email: "lucas.menezes@agrifinance.com.br",
      roleRequested: "bpo",
      submittedAt: "20/08/2026 07:45",
      documents: ["Documento_Identidade_Lucas.pdf", "Termo_NDA_Assinado.pdf", "Contrato_Prestacao_BPO.pdf"],
      checklist: {
        docValidated: true,
        ndaSigned: true,
        companyLinkVerified: true,
        trainingCompleted: false,
      },
      status: "pendente",
    },
  ]);

  const addAuditLog = (entry: Omit<AuditLogEntry, "id" | "timestamp" | "actor">) => {
    const newEntry: AuditLogEntry = {
      id: `log-${Date.now()}`,
      timestamp: `${dateBR(new Date().toISOString().slice(0, 10))} ${new Date().toLocaleTimeString().slice(0, 5)}`,
      actor: authUser?.email || "Master Admin",
      ...entry,
    };
    const updated = [newEntry, ...auditLogs];
    setAuditLogs(updated);
    try {
      localStorage.setItem("agrobpo:audit_logs", JSON.stringify(updated));
    } catch {}

    // Dispara notificação no sistema
    try {
      const notifsKey = "agrobpo:system_notifications";
      const current = JSON.parse(localStorage.getItem(notifsKey) || "[]");
      const notif = {
        id: `notif-${Date.now()}`,
        title: `Ação de Acesso: ${entry.action}`,
        message: `${entry.details} (${entry.userEmail})`,
        time: newEntry.timestamp,
        unread: true,
      };
      localStorage.setItem(notifsKey, JSON.stringify([notif, ...current]));
    } catch {}
  };

  useEffect(() => {
    fetchUsersWithRoles().then((u) => {
      if (u.length > 0) setUsersList(u);
      else {
        setUsersList([
          {
            id: "u1",
            name: "Iago Carvalho Pereira",
            email: "iago.carvalho1@mail.uft.edu.br",
            role: "admin",
            status: "ativo",
          },
          { id: "u2", name: "Iago Manguary", email: "imanguary@gmail.com", role: "admin", status: "ativo" },
          { id: "u3", name: "Iago Pessoal", email: "manguarypessoal@gmail.com", role: "admin", status: "ativo" },
          { id: "u4", name: "Marina Souza", email: "marina@bpoflow.com.br", role: "bpo", status: "ativo" },
          {
            id: "u5",
            name: "Lucas Menezes",
            email: "lucas.menezes@agrifinance.com.br",
            role: "bpo",
            status: "pendente",
          },
        ]);
      }
    });
  }, []);

  const isMasterUser = isMaster || MASTER_EMAILS.includes((authUser?.email || "").toLowerCase().trim());

  if (!isMasterUser) {
    return (
      <AppShell title="Acesso Restrito">
        <div className="panel flex flex-col items-center gap-3 p-12 text-center">
          <ShieldAlert className="size-10 text-destructive" />
          <h2 className="text-lg font-bold">Módulo Exclusivo para Super Administradores</h2>
          <p className="text-xs text-muted-foreground max-w-md">
            Apenas os e-mails mestres cadastrados têm permissão para aprovar contas, conceder desbloqueios e auditar
            acessos.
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

  // Ações de Usuário
  const handleUpdateRole = (userId: string, role: Role) => {
    const target = usersList.find((u) => u.id === userId);
    setUsersList((prev) => prev.map((u) => (u.id === userId ? { ...u, role } : u)));
    addAuditLog({
      userEmail: target?.email || "usuario",
      action: "MUDANCA_PAPEL",
      details: `Papel alterado para '${roleLabel[role]}'`,
      justification: "Revisão periódica de alçada",
    });
    toast.success(`Papel alterado para "${roleLabel[role]}" com sucesso!`);
  };

  const handleToggleStatus = (userId: string) => {
    const target = usersList.find((u) => u.id === userId);
    const nextStatus = target?.status === "ativo" ? "bloqueado" : "ativo";

    setUsersList((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, status: nextStatus, tempExpiresAt: undefined } : u)),
    );

    addAuditLog({
      userEmail: target?.email || "usuario",
      action: nextStatus === "ativo" ? "APROVACAO" : "BLOQUEIO",
      details: nextStatus === "ativo" ? "Conta aprovada e ativada" : "Conta bloqueada",
      justification: nextStatus === "ativo" ? "Aprovação manual pelo Mestre" : "Bloqueio preventivo de segurança",
    });

    toast.success(`Status de ${target?.email} alterado para ${nextStatus.toUpperCase()}`);
  };

  // Desbloqueio Temporário
  const handleConfirmTempUnlock = () => {
    if (!tempUnlockUser || !tempReason.trim()) {
      toast.error("Informe a justificativa do desbloqueio temporário.");
      return;
    }

    setUsersList((prev) =>
      prev.map((u) =>
        u.id === tempUnlockUser.id
          ? {
              ...u,
              status: "temporario",
              tempExpiresAt: tempDate,
              tempReason,
            }
          : u,
      ),
    );

    addAuditLog({
      userEmail: tempUnlockUser.email,
      action: "DESBLOQUEIO_TEMP",
      details: `Desbloqueio temporário concedido até ${dateBR(tempDate)}`,
      justification: tempReason,
      validUntil: tempDate,
    });

    toast.success(`Acesso temporário concedido a ${tempUnlockUser.email} até ${dateBR(tempDate)}!`);
    setTempUnlockUser(null);
    setTempReason("");
  };

  // Checklist de Solicitação
  const handleChecklistToggle = (reqId: string, itemKey: keyof AccessRequestPackage["checklist"]) => {
    setAccessRequests((prev) =>
      prev.map((r) => (r.id === reqId ? { ...r, checklist: { ...r.checklist, [itemKey]: !r.checklist[itemKey] } } : r)),
    );
  };

  const handleApproveRequest = (req: AccessRequestPackage) => {
    const isComplete = Object.values(req.checklist).every(Boolean);
    if (!isComplete) {
      toast.warning("Atenção: Nem todos os itens do checklist de conformidade foram marcados.");
    }

    const created = {
      id: `usr-${Date.now()}`,
      name: req.name,
      email: req.email,
      role: req.roleRequested,
      status: "ativo",
    };

    setUsersList((prev) => [created, ...prev]);
    setAccessRequests((prev) => prev.filter((r) => r.id !== req.id));

    addAuditLog({
      userEmail: req.email,
      action: "APROVACAO",
      details: `Solicitação aprovada via Checklist de Admissão (${roleLabel[req.roleRequested]})`,
      justification: "Todos os documentos e conformidades validados",
    });

    toast.success(`Solicitação de ${req.name} aprovada com sucesso!`);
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
                  const isUserMaster = MASTER_EMAILS.includes(u.email.toLowerCase().trim());
                  const isTemp = u.status === "temporario";

                  return (
                    <tr key={u.id} className="hover:bg-secondary/30 transition-colors">
                      <td className="px-4 py-3 font-medium flex items-center gap-2">
                        <span>{u.name}</span>
                        {isUserMaster && (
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
                          disabled={isUserMaster}
                          onValueChange={(v) => handleUpdateRole(u.id, v as Role)}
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
                            <Clock className="size-3" /> Até {dateBR(u.tempExpiresAt)}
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
                        {!isUserMaster ? (
                          <>
                            {/* BOTÃO DESBLOQUEIO TEMPORÁRIO */}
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

                            {/* BOTÃO ATIVAR / BLOQUEAR */}
                            <Button
                              size="sm"
                              variant={u.status === "ativo" ? "ghost" : "default"}
                              className={`h-8 text-xs ${u.status === "ativo" ? "text-destructive hover:bg-destructive/10" : ""}`}
                              onClick={() => handleToggleStatus(u.id)}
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

                {/* DOCUMENTOS ANEXADOS */}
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

                {/* CHECKLIST DE CONFORMIDADE */}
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

                {/* BOTÕES DE DECISÃO */}
                <div className="flex items-center justify-end gap-3 pt-2">
                  <Button
                    variant="outline"
                    className="text-xs text-destructive border-destructive/30 hover:bg-destructive/10"
                    onClick={() => {
                      setAccessRequests((prev) => prev.filter((r) => r.id !== req.id));
                      addAuditLog({
                        userEmail: req.email,
                        action: "BLOQUEIO",
                        details: "Solicitação de acesso rejeitada na análise de checklist",
                        justification: "Inconsistência nos documentos apresentados",
                      });
                      toast.info("Solicitação rejeitada.");
                    }}
                  >
                    Rejeitar Solicitação
                  </Button>

                  <Button
                    className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                    onClick={() => handleApproveRequest(req)}
                  >
                    <Check className="size-4 mr-1" /> Aprovar e Liberar Conta Definitiva
                  </Button>
                </div>
              </div>
            ))
          )}
        </TabsContent>

        {/* ABA 3: TRILHA DE AUDITORIA (LOGS CRONOLÓGICOS) */}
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
              onClick={handleConfirmTempUnlock}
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
