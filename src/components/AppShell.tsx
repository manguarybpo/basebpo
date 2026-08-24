import { useState, useEffect, type ReactNode } from "react";
import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Barcode,
  Bell,
  Boxes,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock,
  FileBarChart,
  FileCheck2,
  FileSignature,
  FileSpreadsheet,
  GaugeCircle,
  History,
  KanbanSquare,
  Landmark,
  Layers,
  LayoutDashboard,
  LineChart,
  Lock,
  LogOut,
  Moon,
  ReceiptText,
  RefreshCw,
  Repeat,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sprout,
  Sun,
  Tags,
  Trash2,
  TrendingDown,
  TrendingUp,
  Truck,
  UserCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useActiveClient } from "@/context/client-context";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSession } from "@/context/session-context";
import { moduleByPath, roleLabel, type ModuleId } from "@/lib/roles";
import { ClientPicker } from "@/components/ClientPicker";
import { useTheme } from "@/context/theme-context";
import { useAuth } from "@/context/auth-context";
import { BrandLogo } from "@/components/BrandLogo";

// COTAÇÕES DE MERCADO
const liveQuotes = [
  { id: "usd", name: "Dólar", code: "USD/BRL", price: "R$ 5,17", change: -0.9, unit: "Câmbio" },
  { id: "soja", name: "Soja", code: "Cepea/PR", price: "R$ 151,36", change: 0.81, unit: "sc 60kg" },
  { id: "milho", name: "Milho", code: "Cepea/SP", price: "R$ 68,50", change: 0.45, unit: "sc 60kg" },
  { id: "boi", name: "Boi Gordo", code: "B3/SP", price: "R$ 318,50", change: 0.6, unit: "@ arroba" },
  { id: "cafe", name: "Café Arábica", code: "Cepea", price: "R$ 1.815,45", change: 1.72, unit: "sc 60kg" },
];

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
  const {
    loading: authLoading,
    session,
    signOut,
    fullName,
    isMaster,
    user: authUser,
    approval,
    refreshApproval,
  } = useAuth();
  const navigate = useNavigate();

  // TODOS OS MENUS INICIAM SEMPRE ABERTOS
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    operacional: true,
    patrimonio: true,
    documentos: true,
    analise: true,
    cadastros: true,
    admin: true,
  });

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // NOTIFICAÇÕES DO SISTEMA
  const [notifications, setNotifications] = useState<any[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem("agrobpo:system_notifications");
      return saved
        ? JSON.parse(saved)
        : [
            {
              id: "n1",
              title: "Nova solicitação de acesso",
              message: "lucas.menezes@agrifinance.com.br aguarda revisão de checklist.",
              time: "Hoje 07:45",
              unread: true,
            },
            {
              id: "n2",
              title: "Conta Aprovada",
              message: "marina@bpoflow.com.br foi ativada como Operador BPO.",
              time: "Ontem 18:00",
              unread: false,
            },
          ];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (!authLoading && !session) void navigate({ to: "/auth", replace: true });
  }, [authLoading, session, navigate]);

  const pathname = useRouterState({ select: (st) => st.location.pathname });
  const currentModule = moduleByPath[pathname];
  const allowed = !currentModule || can(currentModule);

  const userEmail = (authUser?.email || "").toLowerCase().trim();
  const isBlocked = !isMaster && approval === "blocked";
  const isPending = !isMaster && (approval === "pending" || approval === null);

  if (authLoading || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground bg-background">
        Carregando sua sessão…
      </div>
    );
  }

  if (isBlocked || isPending) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 text-center text-slate-100">
        <div className="mx-auto max-w-md space-y-6 rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">
          <div
            className={`mx-auto flex size-16 items-center justify-center rounded-2xl border ${
              isBlocked
                ? "bg-red-500/10 text-red-400 border-red-500/20"
                : "bg-amber-500/10 text-amber-400 border-amber-500/20"
            }`}
          >
            <Clock className={`size-8 ${isBlocked ? "" : "animate-pulse"}`} />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold font-display text-white">
              {isBlocked ? "Conta Bloqueada" : "Acesso Aguardando Liberação"}
            </h1>
            <p className="text-xs text-slate-400 leading-relaxed">
              {isBlocked ? (
                <>
                  O acesso da conta <strong className="text-white font-mono">{userEmail}</strong> foi bloqueado por um
                  Administrador Mestre. Fale com o responsável para reativar.
                </>
              ) : (
                <>
                  Sua conta (<strong className="text-white font-mono">{userEmail}</strong>) foi registrada e aguarda
                  aprovação pelo Administrador Mestre. Esta tela libera sozinha assim que a aprovação for feita.
                </>
              )}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => void refreshApproval()}
              className="flex-1 border-slate-800 bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white text-xs"
            >
              Verificar agora
            </Button>
            <Button
              variant="outline"
              onClick={() => void signOut()}
              className="flex-1 border-slate-800 bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white gap-2 text-xs"
            >
              <LogOut className="size-4" /> Sair
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!chosen) return <ClientPicker />;

  const unreadCount = notifications.filter((n) => n.unread).length;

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
      id: "patrimonio",
      label: "Patrimônio & Imóveis",
      icon: Building2,
      items: [{ to: "/imoveis", label: "Imóveis, Bens & Estoque", icon: Building2, module: "imoveis" }],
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
        { to: "/categorias", label: "Plano de Contas DRE", icon: Tags, module: "categorias" },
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
          label: "Governança & Acessos",
          icon: SlidersHorizontal,
          module: "permissoes",
          adminOnly: true,
        },
        {
          to: "/auditoria",
          label: "Trilha de Auditoria",
          icon: History,
          module: "permissoes",
          adminOnly: true,
        },
      ],
    },
  ];

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* SIDEBAR COM O LOGO */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar lg:flex z-30 shadow-sm">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-sidebar-border px-5">
          <Link to="/" className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-md shadow-emerald-500/20">
              <BrandLogo size={20} color="#ffffff" />
            </span>
            <div className="leading-tight">
              <p className="font-display font-bold text-sm text-sidebar-foreground">BPO Flow</p>
              <p className="text-[10px] text-muted-foreground font-medium">{segment.brand}</p>
            </div>
          </Link>
          {isMaster ? (
            <Badge variant="outline" className="border-primary/40 bg-primary/10 text-primary text-[9px] px-1.5 py-0">
              Master
            </Badge>
          ) : null}
        </div>

        {/* NAVEGAÇÃO EXPANDIDA POR PADRÃO */}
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
              title="Voltar à seleção de cliente"
            >
              <Repeat className="size-3.5" />
              <span className="hidden md:inline">Trocar Cliente</span>
            </Button>
          </div>

          <div className="flex items-center gap-3">
            {/* 🔔 CENTRAL DE NOTIFICAÇÕES */}
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="relative rounded-lg border border-border p-2 text-muted-foreground hover:text-foreground transition-colors"
                  title="Notificações do Sistema"
                >
                  <Bell className="size-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-80 p-0 shadow-xl border-border" align="end">
                <div className="p-3 border-b border-border flex items-center justify-between bg-secondary/30">
                  <p className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Bell className="size-3.5 text-primary" /> Notificações de Acesso
                  </p>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-6 text-[10px] px-1 text-muted-foreground"
                    onClick={() => {
                      setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
                      try {
                        localStorage.setItem(
                          "agrobpo:system_notifications",
                          JSON.stringify(notifications.map((n) => ({ ...n, unread: false }))),
                        );
                      } catch {}
                    }}
                  >
                    Marcar como lidas
                  </Button>
                </div>
                <div className="divide-y divide-border max-h-64 overflow-y-auto">
                  {notifications.map((n) => (
                    <div key={n.id} className={`p-3 text-xs space-y-1 ${n.unread ? "bg-primary/5" : ""}`}>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-foreground">{n.title}</span>
                        <span className="text-[10px] text-muted-foreground">{n.time}</span>
                      </div>
                      <p className="text-muted-foreground leading-relaxed">{n.message}</p>
                    </div>
                  ))}
                  {notifications.length === 0 && (
                    <p className="p-4 text-center text-xs text-muted-foreground">Nenhuma notificação recente.</p>
                  )}
                </div>
              </PopoverContent>
            </Popover>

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
              <p className="text-[10px] text-muted-foreground mt-0.5">
                {isMaster ? "Super Administrador" : roleLabel[user.role]}
              </p>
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

        {/* TICKER DE COTAÇÕES EM TEMPO REAL */}
        <div className="border-b border-border/80 bg-secondary/30 px-6 py-2 flex items-center justify-between overflow-x-auto text-xs gap-4">
          <div className="flex items-center gap-6 overflow-x-auto shrink-0">
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              <Sparkles className="size-3.5 text-amber-500" /> Mercado Hoje:
            </span>

            {liveQuotes.map((q) => {
              const isPositive = q.change >= 0;
              return (
                <div key={q.id} className="flex items-center gap-2 whitespace-nowrap">
                  <span className="font-semibold text-foreground">
                    {q.name} ({q.unit})
                  </span>
                  <strong className="num font-bold text-foreground">{q.price}</strong>
                  <span
                    className={`inline-flex items-center text-[10px] font-semibold ${
                      isPositive ? "text-emerald-500" : "text-rose-500"
                    }`}
                  >
                    {isPositive ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />}
                    {Math.abs(q.change).toFixed(2)}%
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Badge variant="outline" className="text-[10px] border-primary/30 text-primary py-0">
              Cepea / B3 / Bacen
            </Badge>
            <button
              type="button"
              onClick={() => toast.success("Cotações sincronizadas!")}
              className="rounded p-1 text-muted-foreground hover:text-foreground transition-colors"
              title="Atualizar cotações"
            >
              <RefreshCw className="size-3.5" />
            </button>
          </div>
        </div>

        {/* CONTEÚDO PRINCIPAL */}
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
