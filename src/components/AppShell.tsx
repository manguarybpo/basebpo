import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Landmark,
  Sprout,
  LineChart,
  FileBarChart,
  Leaf,
  Bell,
  Users,
  Truck,
  Tags,
  Boxes,
  Lock,
  FileSignature,
  ReceiptText,
  Barcode,
  KanbanSquare,
  CalendarDays,
  ShieldCheck,
  GaugeCircle,
  ClipboardList,
  Layers,
  Repeat,
  SlidersHorizontal,
  Sun,
  Moon,
  Sparkles,
  LogOut,
} from "lucide-react";
import type { ReactNode } from "react";
import { useActiveClient } from "@/context/client-context";
import { commodities } from "@/lib/mock-data";
import { num } from "@/lib/format";
import { segmentList, type SegmentId } from "@/lib/segments";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useSession } from "@/context/session-context";
import { moduleByPath, roleLabel, type ModuleId } from "@/lib/roles";
import { ClientPicker } from "@/components/ClientPicker";
import { useTheme } from "@/context/theme-context";
import { useAuth } from "@/context/auth-context";
import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

type NavItem = {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  module: ModuleId;
  /** quando definido, o item só aparece para clientes destes nichos */
  segments?: SegmentId[];
};

const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: "Operacional",
    items: [
      { to: "/", label: "Painel principal", icon: LayoutDashboard, module: "cockpit" },
      { to: "/painel", label: "Painel do operador", icon: GaugeCircle, module: "painel" },
      { to: "/lancamentos", label: "Lançamentos", icon: ArrowLeftRight, module: "lancamentos" },
      { to: "/conciliacao", label: "Conciliação", icon: Landmark, module: "conciliacao" },
      { to: "/safras", label: "Safras & Glebas", icon: Sprout, module: "safras", segments: ["agro"] },
      { to: "/agenda", label: "Agenda do operador", icon: KanbanSquare, module: "agenda" },
      { to: "/calendario", label: "Agenda financeira", icon: CalendarDays, module: "calendario" },
      { to: "/portal", label: "Portal do cliente", icon: ShieldCheck, module: "portal" },
    ],
  },
  {
    label: "Documentos & Obrigações",
    items: [
      { to: "/contratos", label: "Contratos", icon: FileSignature, module: "contratos" },
      { to: "/notas-fiscais", label: "Notas fiscais", icon: ReceiptText, module: "notas-fiscais" },
      { to: "/boletos", label: "Boletos", icon: Barcode, module: "boletos" },
      { to: "/documentos", label: "IA de documentos", icon: Sparkles, module: "documentos" },
      { to: "/obrigacoes", label: "Obrigações financeiras", icon: ClipboardList, module: "obrigacoes" },
    ],
  },
  {
    label: "Análise",
    items: [
      { to: "/fluxo-de-caixa", label: "Fluxo de Caixa", icon: LineChart, module: "fluxo" },
      { to: "/dre", label: "DRE Gerencial", icon: FileBarChart, module: "dre" },
    ],
  },
  {
    label: "Cadastros",
    items: [
      { to: "/clientes", label: "Clientes", icon: Users, module: "clientes" },
      { to: "/fornecedores", label: "Fornecedores", icon: Truck, module: "fornecedores" },
      { to: "/categorias", label: "Categorias", icon: Tags, module: "categorias" },
      { to: "/centros-de-custo", label: "Centros de Custo", icon: Boxes, module: "centros" },
    ],
  },
  {
    label: "Administração",
    items: [
      { to: "/permissoes", label: "Permissões de acesso", icon: SlidersHorizontal, module: "permissoes" },
    ],
  },
];

const kindLabel: Record<string, string> = { PF: "Pessoa Física", PJ: "Pessoa Jurídica", RURAL: "Produtor Rural" };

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
  const { client, clients, setClientId, chosen, clearClient, segment, setSegment, scope, setScope } =
    useActiveClient();
  const { user, users, setUserId, can } = useSession();
  const { theme, toggleTheme } = useTheme();
  const { loading: authLoading, session, signOut, fullName, user: authUser } = useAuth();
  const accountEmail = authUser?.email ?? "";
  const navigate = useNavigate();

  useEffect(() => {
    if (!authLoading && !session) void navigate({ to: "/auth", replace: true });
  }, [authLoading, session, navigate]);
  const pathname = useRouterState({ select: (st) => st.location.pathname });
  const currentModule = moduleByPath[pathname];
  const allowed = !currentModule || can(currentModule);
  const visibleGroups = navGroups
    .map((g) => ({
      ...g,
      items: g.items.filter(
        (i) => can(i.module) && (!i.segments || i.segments.includes(client.segment)),
      ),
    }))
    .filter((g) => g.items.length);
  const visibleNav = visibleGroups.flatMap((g) => g.items);

  if (authLoading || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Carregando sua sessão…
      </div>
    );
  }

  if (!chosen) return <ClientPicker />;

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <div className="flex items-center gap-2 px-5 py-5">
          <span className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
            {client.segment === "agro" ? <Leaf className="size-5" /> : <Layers className="size-5" />}
          </span>
          <div className="leading-tight">
            <p className="font-display text-sm font-bold text-sidebar-foreground">{segment.brand}</p>
            <p className="text-[11px] text-muted-foreground">{segment.tagline}</p>
          </div>
        </div>
        <nav className="flex-1 space-y-4 overflow-y-auto px-3 pb-4">
          {visibleGroups.map((group) => (
            <div key={group.label} className="space-y-1">
              <p className="px-3 pt-1 text-[10px] font-semibold tracking-widest text-muted-foreground uppercase">
                {group.label}
              </p>
              {group.items.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  activeOptions={{ exact: item.to === "/" }}
                  className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[status=active]:bg-sidebar-accent data-[status=active]:font-medium data-[status=active]:text-sidebar-primary"
                >
                  <item.icon className="size-4" />
                  {item.label}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        {segment.showCommodities ? (
          <div className="m-3 rounded-md border border-sidebar-border bg-sidebar-accent/40 p-3">
            <p className="mb-2 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              Cotações de hoje
            </p>
            <ul className="space-y-1.5">
              {commodities.map((c) => (
                <li key={c.id} className="flex items-center justify-between text-xs">
                  <span className="text-sidebar-foreground">{c.name}</span>
                  <span className="num flex items-center gap-1.5">
                    R$ {num(c.price)}
                    <span className={c.change >= 0 ? "text-success" : "text-destructive"}>
                      {c.change >= 0 ? "+" : ""}
                      {num(c.change, 1)}%
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="m-3 rounded-md border border-sidebar-border bg-sidebar-accent/40 p-3">
            <p className="mb-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              Nicho do cliente
            </p>
            <p className="text-sm font-medium text-sidebar-foreground">{segment.label}</p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Centro de custo tratado como “{segment.terms.costCenter}”.
            </p>
          </div>
        )}
      </aside>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur">
          <div className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
            <Select value={client.id} onValueChange={setClientId}>
              <SelectTrigger className="h-11 w-full min-w-[16rem] sm:w-auto">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {clients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    <span className="flex flex-col items-start">
                      <span className="font-medium">{c.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {kindLabel[c.kind]} · {c.doc}
                      </span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Badge variant="outline" className="border-primary/40 text-primary">
              Cliente ativo
            </Badge>
            <Select value={client.segment} onValueChange={(v) => setSegment(v as SegmentId)}>
              <SelectTrigger className="h-11 w-auto min-w-[11rem]" aria-label="Nicho do cliente">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {segmentList.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    <span className="flex flex-col items-start">
                      <span className="font-medium">{s.label}</span>
                      <span className="text-xs text-muted-foreground">{s.tagline}</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={scope} onValueChange={(v) => setScope(v as "ativo" | "todos")}>
              <SelectTrigger className="h-11 w-auto min-w-[12rem]" aria-label="Filtro de cliente">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ativo">Somente cliente ativo</SelectItem>
                <SelectItem value="todos">Toda a carteira</SelectItem>
              </SelectContent>
            </Select>
            <span className="hidden text-xs text-muted-foreground md:inline">{client.city}</span>
            <div className="ml-auto flex items-center gap-3">
              {user.role === "cliente" ? null : (
                <button
                  type="button"
                  onClick={clearClient}
                  className="flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs text-muted-foreground transition-colors hover:text-foreground"
                >
                  <Repeat className="size-3.5" /> Trocar cliente
                </button>
              )}
              <button
                type="button"
                onClick={toggleTheme}
                className="rounded-md border border-border p-2 text-muted-foreground transition-colors hover:text-foreground"
                aria-label={theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro"}
                title={theme === "dark" ? "Tema claro" : "Tema escuro"}
              >
                {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
              </button>
              <button
                type="button"
                className="relative rounded-md border border-border p-2 text-muted-foreground transition-colors hover:text-foreground"
                aria-label="Notificações"
              >
                <Bell className="size-4" />
                <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-accent-foreground">
                  {client.pendingRecon > 9 ? "9+" : client.pendingRecon}
                </span>
              </button>
              <Select value={user.id} onValueChange={setUserId}>
                <SelectTrigger className="h-11 w-auto min-w-[13rem]" aria-label="Perfil de acesso">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {users.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      <span className="flex items-center gap-2">
                        <span className="flex size-6 items-center justify-center rounded-full bg-secondary text-[10px] font-semibold">
                          {u.initials}
                        </span>
                        <span className="flex flex-col items-start">
                          <span className="font-medium">{u.name}</span>
                          <span className="text-xs text-muted-foreground">{roleLabel[u.role]}</span>
                        </span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Badge variant="outline" className="hidden gap-1 border-info/40 text-info sm:flex">
                <ShieldCheck className="size-3" /> {roleLabel[user.role]}
              </Badge>
              <div className="flex items-center gap-2 rounded-md border border-border px-3 py-1.5">
                <div className="hidden leading-tight sm:block">
                  <p className="max-w-[14rem] truncate text-xs font-medium">
                    {fullName || accountEmail || "Usuário"}
                  </p>
                  <p className="max-w-[14rem] truncate text-[11px] text-muted-foreground">
                    {accountEmail}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => void signOut()}
                  aria-label="Sair da conta"
                  title="Sair"
                >
                  <LogOut className="size-4" />
                  <span className="text-xs">Sair</span>
                </Button>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-2 sm:hidden">
            <span className="min-w-0 truncate text-[11px] text-muted-foreground">
              {accountEmail || fullName}
            </span>
            <button
              type="button"
              onClick={() => void signOut()}
              className="flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] text-muted-foreground"
            >
              <LogOut className="size-3" /> Sair
            </button>
          </div>
          <nav className="flex gap-1 overflow-x-auto border-t border-border px-2 py-1 lg:hidden">
            {visibleNav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: item.to === "/" }}
                className="rounded-md px-3 py-1.5 text-xs whitespace-nowrap text-muted-foreground data-[status=active]:bg-secondary data-[status=active]:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </header>

        <main className="px-4 py-6 sm:px-6">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold">{title}</h1>
              {subtitle ? <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p> : null}
            </div>
            {actions}
          </div>
          {allowed ? (
            children
          ) : (
            <div className="panel flex flex-col items-center gap-3 px-6 py-16 text-center">
              <span className="rounded-md bg-destructive/10 p-3 text-destructive">
                <Lock className="size-6" />
              </span>
              <h2 className="text-lg font-semibold">Acesso restrito</h2>
              <p className="max-w-md text-sm text-muted-foreground">
                O perfil <strong>{roleLabel[user.role]}</strong> não tem permissão para o módulo desta
                página. Solicite acesso ao administrador da conta.
              </p>
              <Link to="/" className="text-sm font-medium text-primary hover:underline">
                Voltar ao Painel principal
              </Link>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}