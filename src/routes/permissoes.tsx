import { Fragment } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Lock, RotateCcw, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ClientAccessPanel } from "@/components/ClientAccessPanel";
import { ClientCreatePanel } from "@/components/ClientCreatePanel";
import { useSession } from "@/context/session-context";
import {
  lockedForAdmin,
  moduleGroups,
  moduleLabel,
  pathByModule,
  roleLabel,
  type Role,
  type ModuleId,
} from "@/lib/roles";

export const Route = createFileRoute("/permissoes")({
  head: () => ({
    meta: [
      { title: "Permissões de acesso — BPO Flow" },
      {
        name: "description",
        content:
          "Administrador define quais módulos e rotas cada perfil (Admin, Operador BPO e Cliente) pode abrir.",
      },
      { property: "og:title", content: "Permissões de acesso — BPO Flow" },
      {
        property: "og:description",
        content: "Matriz de permissões por perfil e módulo do painel BPO.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PermissoesPage,
});

const roles: Role[] = ["admin", "bpo", "cliente"];

function PermissoesPage() {
  const { permissions, toggleModule, setRoleModules, resetPermissions } = useSession();

  const isLocked = (role: Role, m: ModuleId) => role === "admin" && lockedForAdmin.includes(m);

  return (
    <AppShell
      title="Permissões de acesso"
      subtitle="Módulos por perfil, autorização de clientes por usuário e cadastro de novos clientes"
      actions={
        <Button
          variant="outline"
          onClick={() => {
            resetPermissions();
            toast.success("Permissões restauradas para o padrão");
          }}
        >
          <RotateCcw className="size-4" /> Restaurar padrão
        </Button>
      }
    >
      <Tabs defaultValue="modulos">
        <TabsList className="mb-4">
          <TabsTrigger value="modulos">Módulos por perfil</TabsTrigger>
          <TabsTrigger value="acesso">Acesso por cliente</TabsTrigger>
          <TabsTrigger value="clientes">Criar clientes</TabsTrigger>
        </TabsList>

        <TabsContent value="acesso">
          <ClientAccessPanel />
        </TabsContent>
        <TabsContent value="clientes">
          <ClientCreatePanel />
        </TabsContent>

        <TabsContent value="modulos" className="space-y-4">
        <div className="panel flex flex-wrap items-center gap-3 p-4 text-sm text-muted-foreground">
          <ShieldCheck className="size-4 text-primary" />
          As mudanças valem para o menu lateral e também bloqueiam o acesso direto pela URL. Painel principal e
          Permissões ficam sempre ativos para o Administrador.
        </div>

        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[42rem] text-sm">
            <thead className="border-b border-border text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Módulo / rota</th>
                {roles.map((r) => (
                  <th key={r} className="px-4 py-3 text-center">
                    {roleLabel[r]}
                    <div className="mt-0.5 text-[10px] font-normal">
                      {permissions[r].length} módulos
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {moduleGroups.map((group) => (
                <Fragment key={group.label}>
                  <tr className="bg-secondary/40">
                    <td
                      colSpan={4}
                      className="px-4 py-2 text-[10px] font-semibold tracking-widest uppercase"
                    >
                      {group.label}
                    </td>
                  </tr>
                  {group.modules.map((m) => (
                    <tr key={m} className="border-b border-border/60 last:border-0">
                      <td className="px-4 py-3">
                        <p className="font-medium">{moduleLabel[m]}</p>
                        <p className="num text-xs text-muted-foreground">{pathByModule[m]}</p>
                      </td>
                      {roles.map((r) => (
                        <td key={r} className="px-4 py-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <Switch
                              checked={permissions[r].includes(m) || isLocked(r, m)}
                              disabled={isLocked(r, m)}
                              aria-label={`${moduleLabel[m]} para ${roleLabel[r]}`}
                              onCheckedChange={() => toggleModule(r, m)}
                            />
                            {isLocked(r, m) ? (
                              <Lock className="size-3 text-muted-foreground" />
                            ) : null}
                          </div>
                        </td>
                      ))}
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-border">
                <td className="px-4 py-3 text-xs text-muted-foreground">Ações rápidas</td>
                {roles.map((r) => (
                  <td key={r} className="px-4 py-3">
                    <div className="flex justify-center gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setRoleModules(r, moduleGroups.flatMap((g) => g.modules))
                        }
                      >
                        Tudo
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setRoleModules(r, r === "admin" ? lockedForAdmin : [])}
                      >
                        Nada
                      </Button>
                    </div>
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="flex flex-wrap gap-2">
          {roles.map((r) => (
            <Badge key={r} variant="outline" className="gap-1 border-primary/40 text-primary">
              {roleLabel[r]}: {permissions[r].length}/{moduleGroups.flatMap((g) => g.modules).length}
            </Badge>
          ))}
        </div>
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}