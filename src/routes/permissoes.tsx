import { useState, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Check,
  CheckCircle2,
  Lock,
  Plus,
  RotateCcw,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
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
import { fetchUsersWithRoles, setUserApproval, setUserRole, type AccessUser } from "@/lib/remote";
import { roleLabel, type Role } from "@/lib/roles";

export const Route = createFileRoute("/permissoes")({
  head: () => ({
    meta: [
      { title: "Gestão de Usuários & Acessos — BPO Flow" },
      {
        name: "description",
        content: "Painel mestre para aprovação de contas, papéis e liberação de clientes.",
      },
    ],
  }),
  component: PermissoesPage,
});

export function PermissoesPage() {
  const { user: authUser, isMaster } = useAuth();
  const [usersList, setUsersList] = useState<AccessUser[]>([]);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  // Novo usuário
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState<Role>("bpo");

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
          { id: "u5", name: "Novo Solicitante", email: "solicitante@empresa.com", role: "cliente", status: "pendente" },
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
            Apenas os e-mails mestres cadastrados têm permissão para aprovar contas e alterar papéis de usuários.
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

  const handleUpdateRole = async (userId: string, role: Role) => {
    const previous = usersList;
    setUsersList((prev) => prev.map((u) => (u.id === userId ? { ...u, role } : u)));
    try {
      await setUserRole(userId, role);
      toast.success(`Papel alterado para "${roleLabel[role]}" com sucesso!`);
    } catch {
      setUsersList(previous);
      toast.error("Não foi possível alterar o papel (somente contas mestres podem).");
    }
  };

  const handleToggleStatus = async (userId: string) => {
    const target = usersList.find((u) => u.id === userId);
    if (!target) return;
    const nextStatus = target.status === "ativo" ? "bloqueado" : "ativo";
    const previous = usersList;
    setUsersList((prev) => prev.map((u) => (u.id === userId ? { ...u, status: nextStatus } : u)));
    try {
      await setUserApproval(userId, nextStatus === "ativo" ? "approved" : "blocked");
      toast.success(`Usuário ${target.email} agora está ${nextStatus.toUpperCase()}`);
    } catch {
      setUsersList(previous);
      toast.error("Não foi possível alterar o status (somente contas mestres podem).");
    }
  };

  const handleCreateUser = () => {
    if (!newEmail.trim() || !newName.trim()) {
      toast.error("Preencha o nome e o e-mail.");
      return;
    }
    const created: AccessUser = {
      id: `usr-${Date.now()}`,
      name: newName.trim(),
      email: newEmail.trim(),
      role: newRole,
      status: "ativo",
    };
    setUsersList((prev) => [created, ...prev]);
    toast.success(`Usuário ${created.email} cadastrado e liberado!`);
    setNewName("");
    setNewEmail("");
    setModalOpen(false);
  };

  const filteredUsers = usersList.filter(
    (u) => u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <AppShell
      title="Gestão de Usuários & Permissões"
      subtitle="Aprovação de acessos, papéis (Admin/BPO/Cliente) e liberação de clientes por operador"
      actions={
        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <UserPlus className="size-4" /> Convidar / Criar Usuário
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Liberar Novo Usuário</DialogTitle>
              <DialogDescription>Cadastre as credenciais autorizadas para acessar a plataforma.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label>Nome Completo *</Label>
                <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Ex: Carlos Silva" />
              </div>
              <div className="space-y-1.5">
                <Label>E-mail de Acesso *</Label>
                <Input
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="operador@bpoflow.com.br"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Papel no Sistema</Label>
                <Select value={newRole} onValueChange={(v) => setNewRole(v as Role)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Administrador (Acesso Total)</SelectItem>
                    <SelectItem value="bpo">Operador BPO (Carteira de Clientes)</SelectItem>
                    <SelectItem value="cliente">Cliente (Apenas a Própria Empresa)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setModalOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleCreateUser}>Salvar e Liberar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      }
    >
      <Tabs defaultValue="usuarios" className="space-y-4">
        <TabsList className="bg-secondary/60 p-1">
          <TabsTrigger value="usuarios" className="text-xs font-semibold px-4">
            <Users className="size-3.5 mr-1.5" /> Contas & Aprovação de Acessos
          </TabsTrigger>
          <TabsTrigger value="clientes" className="text-xs font-semibold px-4">
            <ShieldCheck className="size-3.5 mr-1.5" /> Liberação de Clientes por Usuário
          </TabsTrigger>
        </TabsList>

        {/* ABA 1: LISTAGEM DE USUÁRIOS E APROVAÇÃO */}
        <TabsContent value="usuarios" className="space-y-4">
          <div className="panel p-4 flex items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar usuário por nome ou e-mail..."
                className="pl-8 text-xs h-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Badge variant="outline" className="text-xs border-primary/40 text-primary">
              {filteredUsers.length} Usuários Cadastrados
            </Badge>
          </div>

          <div className="panel overflow-x-auto border border-border">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-secondary/30 text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Usuário</th>
                  <th className="px-4 py-3">E-mail</th>
                  <th className="px-4 py-3">Papel Atual</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-right">Ações de Controle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredUsers.map((u) => {
                  const isUserMaster = MASTER_EMAILS.includes(u.email.toLowerCase().trim());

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
                      </td>
                      <td className="px-4 py-3 text-right space-x-1">
                        {!isUserMaster ? (
                          <Button
                            size="sm"
                            variant={u.status === "ativo" ? "outline" : "default"}
                            className="h-8 text-xs"
                            onClick={() => void handleToggleStatus(u.id)}
                          >
                            {u.status === "ativo" ? "Bloquear" : "Aprovar / Ativar"}
                          </Button>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">Protegido</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </TabsContent>

        {/* ABA 2: LIBERAÇÃO DE CLIENTES POR OPERADOR */}
        <TabsContent value="clientes">
          <ClientAccessPanel />
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}
