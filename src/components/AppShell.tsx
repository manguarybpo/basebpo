import { useState, useEffect, type ReactNode } from "react";
import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeftRight,
  Barcode,
  Boxes,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  FileBarChart,
  FileCheck2,
  FileSignature,
  FileSpreadsheet,
  GaugeCircle,
  KanbanSquare,
  Landmark,
  Layers,
  LayoutDashboard,
  Leaf,
  LineChart,
  Lock,
  LogOut,
  Moon,
  ReceiptText,
  Repeat,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sprout,
  Sun,
  Tags,
  Truck,
  UserCheck,
  Users,
} from "lucide-react";
import { useActiveClient } from "@/context/client-context";
import { commodities } from "@/lib/mock-data";
import { num } from "@/lib/format";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSession } from "@/context/session-context";
import { moduleByPath, roleLabel, type ModuleId } from "@/lib/roles";
import { ClientPicker } from "@/components/ClientPicker";
import { useTheme } from "@/context/theme-context";
import { useAuth } from "@/context/auth-context";

type NavItem = {
  to: string;
  label: string;
  icon: React.ElementType;
  module: ModuleId;
  segments?: string[];
  adminOnly?: boolean;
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
  const { client, clients, setClientId, chosen, clearClient, segment } = useActiveClient();
  const { user, can } = useSession();
  const { theme, toggleTheme } = useTheme();
  const { loading: authLoading, session, signOut, fullName, isMaster, user: authUser } = useAuth();
  const navigate = useNavigate();

  // Controle dos grupos abertos/fechados no Accordion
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

  useEffect(() => {
    if (!authLoading && !session) void navigate({ to: "/auth", replace: true });
  }, [authLoading, session, navigate]);

  const pathname = useRouterState({ select: (st) => st.location.pathname });
  const currentModule = moduleByPath[pathname];
  const allowed = !currentModule || can(currentModule);

  const navGroups: NavGroup[] = [
    {
      id: "operacional",
      label: "Operacional",
      icon: LayoutDashboard,
      items: [
        { to: "/", label: "Painel Principal", icon: LayoutDashboard, module: "cockpit" },
        { to: "/painel", label: "Cockpit do Operador", icon: GaugeCircle, module: "painel" },
        { to: "/portal", label: "Portal do Cliente", icon: ShieldCheck, module: "portal" },
        { to: "/lancamentos", label: "Lançamentos", icon: ArrowLeftRight, module: "lancamentos" },
        { to: "/conciliacao", label: "Conciliação", icon: Landmark, module: "conciliacao" },
        { to: "/safras", label: "Safras & Glebas", icon: Sprout, module: "safras", segments: ["agro"] },
        { to: "/calendario", label: "Agenda Financeira", icon: CalendarDays, module: "calendario" },
        { to: "/agenda", label: "Agenda do Operador", icon: KanbanSquare, module: "agenda" },
      ],
    },
    {
      id: "documentos",
      label: "Documentos",
      icon: ReceiptText,
      items: [
        { to: "/obrigacoes", label: "Obrigações", icon: ClipboardList, module: "obrigacoes" },
        { to: "/notas-fiscais", label: "Notas Fiscais", icon: FileCheck2, module: "notas-fiscais" },
        { to: "/boletos", label: "Boletos", icon: Barcode, module: "boletos" },
        { to: "/contratos", label: "Contratos & Barter", icon: FileSignature, module: "contratos" },
        { to: "/documentos", label: "Leitor IA", icon: Sparkles, module: "documentos" },
      ],
    },
    {
      id: "analise",
      label: "Relatórios & Análise",
      icon: LineChart,
      items: [
        { to: "/fluxo-de-caixa", label: "Fluxo de Caixa", icon: LineChart, module: "fluxo" },
        { to: "/dre", label: "DRE Gerencial", icon: FileBarChart, module: "dre" },
      ],
    },
    {
      id: "cadastros",
      label: "Cadastros",
      icon: Tags,
      items: [
        { to: "/clientes", label: "Clientes & Produtores", icon: Users, module: "clientes" },
        { to: "/fornecedores", label: "Fornecedores", icon: Truck, module: "fornecedores" },
        { to: "/categorias", label: "Categorias DRE", icon: Tags, module: "categorias" },
        { to: "/centros-de-custo", label: "Centros de Custo", icon: Boxes, module: "centros" },
      ],
    },
    {
      id: "admin",
      label: "Administração",
      icon: SlidersHorizontal,
      items: [
        {
          to: "/permissoes",
          label: "Permissões de Acesso",
          icon: SlidersHorizontal,
          module: "permissoes",
          adminOnly: true,
        },
      ],
    },
  ];

  if (authLoading || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Carregando sua sessão…
      </div>
    );
  }

  // Se nenhum cliente foi escolhido, renderiza a tela limpa de seleção
  if (!chosen) return <ClientPicker />;

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* SIDEBAR LATERAL COM ACCORDION */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar lg:flex z-30 shadow-sm">
        {/* Topo / Logo */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-sidebar-border px-5">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground font-bold shadow-sm shadow-primary/20">
              {client.segment === "agro" ? <Leaf className="size-5" /> : <Layers className="size-5" />}
            </span>
            <div className="leading-tight">
              <p className="font-display font-bold text-sm text-sidebar-foreground">BPO Flow</p>
              <p className="text-[10px] text-muted-foreground font-medium">{segment.brand}</p>
            </div>
          </Link>
          {isMaster ? (
            <Badge variant="outline" className="border-primary/40 bg-primary/10 text-primary text-[9px] px-1.5 py-0">
              Admin
            </Badge>
          ) : null}
        </div>

        {/* NAVEGAÇÃO EM GRUPOS */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-2.5">
          {navGroups.map((group) => {
            if (group.id === "admin" && !isMaster) return null;

            const isOpen = openGroups[group.id];
            const GroupIcon = group.icon;

            const filteredItems = group.items.filter((item) => {
              if (item.adminOnly && !isMaster) return false;
              if (item.segments && !item.segments.includes(client.segment)) return false;
              return can(item.module);
            });

            if (filteredItems.length === 0) return null;

            return (
              <div key={group.id} className="space-y-1">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-[11px] font-bold text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors uppercase tracking-wider"
                >
                  <span className="flex items-center gap-2 truncate">
                    <GroupIcon className="size-3.5 text-primary shrink-0" />
                    <span className="truncate">{group.label}</span>
                  </span>
                  {isOpen ? (
                    <ChevronDown className="size-3.5 shrink-0 text-muted-foreground/70" />
                  ) : (
                    <ChevronRight className="size-3.5 shrink-0 text-muted-foreground/70" />
                  )}
                </button>

                {isOpen && (
                  <div className="space-y-0.5 pl-2 border-l border-sidebar-border/60 ml-3 py-0.5">
                    {filteredItems.map((item) => {
                      const isActive = pathname === item.to;
                      const ItemIcon = item.icon;

                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          activeOptions={{ exact: item.to === "/" }}
                          className={`flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-all ${
                            isActive
                              ? "bg-primary/10 text-primary font-semibold border-l-2 border-primary"
                              : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                          }`}
                        >
                          <ItemIcon className="size-3.5 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* RODAPÉ DA SIDEBAR */}
        <div className="border-t border-sidebar-border p-3">
          <div className="rounded-lg border border-sidebar-border bg-sidebar-accent/30 p-2.5 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                Cliente Ativo
              </span>
              <Badge variant="outline" className="text-[9px] px-1 py-0 border-primary/40 text-primary">
                {segment.label}
              </Badge>
            </div>
            <p className="text-xs font-bold truncate text-sidebar-foreground">{client.name}</p>
          </div>
        </div>
      </aside>

      {/* ÁREA PRINCIPAL */}
      <div className="lg:pl-64 flex flex-col flex-1">
        {/* HEADER SUPERIOR */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-background/85 px-6 backdrop-blur-md">
          {/* Seletor do Cliente Ativo + Botão Trocar Cliente */}
          <div className="flex items-center gap-3">
            <Select value={client.id} onValueChange={setClientId}>
              <SelectTrigger className="h-10 min-w-[16rem] border-border bg-background font-medium text-xs sm:text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {clients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    <div className="flex items-center justify-between gap-4">
                      <span className="font-medium">{c.name}</span>
                      <span className="text-[11px] text-muted-foreground">({c.city})</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              size="sm"
              onClick={clearClient}
              className="h-10 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
              title="Voltar à tela de seleção de clientes"
            >
              <Repeat className="size-3.5" />
              <span className="hidden md:inline">Trocar Cliente</span>
            </Button>
          </div>

          {/* Ações Rápidas e Usuário */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg border border-border p-2 text-muted-foreground hover:text-foreground transition-colors"
              title="Alternar Tema"
            >
              {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>

            <div className="hidden sm:block text-right pr-1">
              <p className="text-xs font-semibold leading-none">{fullName || user.name}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">{roleLabel[user.role]}</p>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => void signOut()}
              className="text-xs text-muted-foreground hover:text-destructive gap-1.5"
            >
              <LogOut className="size-4" />
              <span className="hidden sm:inline">Sair</span>
            </Button>
          </div>
        </header>

        {/* CONTEÚDO PRINCIPAL DA PÁGINA */}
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

          {allowed ? (
            children
          ) : (
            <div className="panel flex flex-col items-center gap-3 px-6 py-16 text-center">
              <span className="rounded-md bg-destructive/10 p-3 text-destructive">
                <Lock className="size-6" />
              </span>
              <h2 className="text-lg font-semibold">Acesso restrito</h2>
              <p className="max-w-md text-sm text-muted-foreground">
                O perfil <strong>{roleLabel[user.role]}</strong> não possui autorização para este módulo.
              </p>
              <Link to="/" className="text-sm font-medium text-primary hover:underline">
                Voltar ao Painel Principal
              </Link>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
