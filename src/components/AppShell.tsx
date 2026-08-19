import { useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  ArrowLeftRight,
  Barcode,
  Calendar,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Landmark,
  LayoutDashboard,
  Leaf,
  LogOut,
  ReceiptText,
  Shield,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sprout,
  Tags,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { useActiveClient } from "@/context/client-context";
import { ClientPicker } from "@/components/ClientPicker";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

type NavItem = {
  path: string;
  label: string;
  icon: React.ElementType;
  adminOnly?: boolean;
  agroOnly?: boolean;
};

type NavGroup = {
  id: string;
  label: string;
  icon: React.ElementType;
  items: NavItem[];
};

export function AppShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const { user, isMaster, signOut } = useAuth();
  const { client } = useActiveClient();
  const { location } = useRouterState();

  // Estado dos grupos abertos/fechados no Accordion
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    operacional: true,
    documentos: true,
    analise: true,
    cadastros: false,
    admin: false,
  });

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const navGroups: NavGroup[] = [
    {
      id: "operacional",
      label: "Operacional",
      icon: LayoutDashboard,
      items: [
        { path: "/", label: "Painel Principal", icon: LayoutDashboard },
        { path: "/painel", label: "Cockpit do Operador", icon: UserCheck },
        { path: "/lancamentos", label: "Lançamentos (Pagar/Receber)", icon: ArrowLeftRight },
        { path: "/conciliacao", label: "Conciliação Bancária", icon: Landmark },
        { path: "/safras", label: "Safras & Glebas", icon: Sprout, agroOnly: true },
        { path: "/calendario", label: "Agenda Financeira", icon: Calendar },
      ],
    },
    {
      id: "documentos",
      label: "Documentos & Obrigações",
      icon: FileText,
      items: [
        { path: "/obrigacoes", label: "Obrigações Financeiras", icon: CheckSquare },
        { path: "/notas-fiscais", label: "Notas Fiscais (NFe)", icon: FileCheck2 },
        { path: "/boletos", label: "Boletos Bancários", icon: Barcode },
        { path: "/contratos", label: "Contratos & Barter", icon: ReceiptText },
        { path: "/documentos", label: "Leitor IA de Documentos", icon: Sparkles },
      ],
    },
    {
      id: "analise",
      label: "Análise & Relatórios",
      icon: TrendingUp,
      items: [
        { path: "/fluxo-de-caixa", label: "Fluxo de Caixa Projetado", icon: TrendingUp },
        { path: "/dre", label: "DRE Gerencial Analítico", icon: FileSpreadsheet },
      ],
    },
    {
      id: "cadastros",
      label: "Cadastros Base",
      icon: Tags,
      items: [
        { path: "/clientes", label: "Clientes & Produtores", icon: Users },
        { path: "/fornecedores", label: "Fornecedores & Favorecidos", icon: UserCheck },
        { path: "/categorias", label: "Plano de Contas / DRE", icon: Tags },
        { path: "/centros-de-custo", label: "Centros de Custo", icon: Sliders },
      ],
    },
    {
      id: "admin",
      label: "Administração",
      icon: Shield,
      items: [{ path: "/permissoes", label: "Permissões de Acesso", icon: ShieldCheck, adminOnly: true }],
    },
  ];

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* SIDEBAR LATERAL COM ACCORDION */}
      <aside className="fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-border bg-sidebar transition-all">
        {/* Marca / Logo */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground font-bold shadow-md shadow-primary/20">
              <Leaf className="size-5" />
            </span>
            <div>
              <p className="font-display font-bold text-sm leading-none">BPO Flow</p>
              <p className="text-[10px] text-muted-foreground mt-0.5 font-medium">Cockpit Financeiro</p>
            </div>
          </Link>
          {isMaster ? (
            <Badge variant="outline" className="border-primary/40 bg-primary/10 text-primary text-[10px] px-2 py-0.5">
              Super Admin
            </Badge>
          ) : null}
        </div>

        {/* NAVEGAÇÃO EM GRUPOS RETRÁTEIS */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-3">
          {navGroups.map((group) => {
            if (group.id === "admin" && !isMaster) return null;

            const isOpen = openGroups[group.id];
            const GroupIcon = group.icon;

            return (
              <div key={group.id} className="space-y-1">
                {/* BOTÃO DO ACCORDION / CABEÇALHO DO GRUPO */}
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-secondary/60 hover:text-foreground transition-colors uppercase tracking-wider"
                >
                  <span className="flex items-center gap-2">
                    <GroupIcon className="size-3.5 text-primary" />
                    {group.label}
                  </span>
                  {isOpen ? (
                    <ChevronDown className="size-3.5 transition-transform" />
                  ) : (
                    <ChevronRight className="size-3.5 transition-transform" />
                  )}
                </button>

                {/* SUBMENUS (QUANDO ABERTO) */}
                {isOpen && (
                  <div className="pl-2 space-y-0.5 border-l border-border/50 ml-3 py-1">
                    {group.items.map((item) => {
                      if (item.adminOnly && !isMaster) return null;
                      if (item.agroOnly && client.segment !== "agro") return null;

                      const isActive = location.pathname === item.path;
                      const ItemIcon = item.icon;

                      return (
                        <Link
                          key={item.path}
                          to={item.path}
                          className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-xs font-medium transition-all ${
                            isActive
                              ? "bg-primary text-primary-foreground font-semibold shadow-sm"
                              : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                          }`}
                        >
                          <ItemIcon className="size-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* NICHO / PERFIL DO CLIENTE ATIVO (RODAPÉ DA SIDEBAR) */}
        <div className="border-t border-border p-3">
          <div className="rounded-lg border border-border bg-secondary/30 p-2.5 space-y-1">
            <p className="text-[10px] font-semibold uppercase text-muted-foreground tracking-wider">Cliente Ativo</p>
            <p className="text-xs font-bold truncate">{client.name}</p>
            <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-primary/40 text-primary">
              {client.segment.toUpperCase()}
            </Badge>
          </div>
        </div>
      </aside>

      {/* ÁREA PRINCIPAL / CONTEÚDO */}
      <div className="flex flex-1 flex-col pl-64">
        {/* HEADER FIXO SUPERIOR */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-background/80 px-6 backdrop-blur-md">
          {/* Seletor Global de Cliente */}
          <div className="flex items-center gap-4">
            <ClientPicker />
          </div>

          {/* Ações e Usuário */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right">
              <p className="text-xs font-semibold">{user?.email}</p>
              <p className="text-[10px] text-muted-foreground">{isMaster ? "Super Administrador" : "Operador BPO"}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => signOut()}
              className="text-xs text-muted-foreground hover:text-destructive gap-1.5"
            >
              <LogOut className="size-4" /> Sair
            </Button>
          </div>
        </header>

        {/* CONTEÚDO DA PÁGINA */}
        <main className="flex-1 p-6 space-y-6">
          {(title || actions) && (
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight font-display">{title}</h1>
                {subtitle && <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>}
              </div>
              {actions && <div className="flex items-center gap-2">{actions}</div>}
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
