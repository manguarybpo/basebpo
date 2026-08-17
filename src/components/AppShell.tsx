import { Link } from "@tanstack/react-router";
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
} from "lucide-react";
import type { ReactNode } from "react";
import { useActiveClient } from "@/context/client-context";
import { commodities } from "@/lib/mock-data";
import { num } from "@/lib/format";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

type NavItem = { to: string; label: string; icon: typeof LayoutDashboard };

const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: "Operacional",
    items: [
      { to: "/", label: "Cockpit", icon: LayoutDashboard },
      { to: "/lancamentos", label: "Lançamentos", icon: ArrowLeftRight },
      { to: "/conciliacao", label: "Conciliação", icon: Landmark },
      { to: "/safras", label: "Safras & Glebas", icon: Sprout },
    ],
  },
  {
    label: "Análise",
    items: [
      { to: "/fluxo-de-caixa", label: "Fluxo de Caixa", icon: LineChart },
      { to: "/dre", label: "DRE Gerencial", icon: FileBarChart },
    ],
  },
  {
    label: "Cadastros",
    items: [
      { to: "/clientes", label: "Clientes", icon: Users },
      { to: "/fornecedores", label: "Fornecedores", icon: Truck },
      { to: "/categorias", label: "Categorias", icon: Tags },
      { to: "/centros-de-custo", label: "Centros de Custo", icon: Boxes },
    ],
  },
];

const nav: NavItem[] = navGroups.flatMap((g) => g.items);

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
  const { client, clients, setClientId } = useActiveClient();

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <div className="flex items-center gap-2 px-5 py-5">
          <span className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Leaf className="size-5" />
          </span>
          <div className="leading-tight">
            <p className="font-display text-sm font-bold text-sidebar-foreground">AgroBPO Flow</p>
            <p className="text-[11px] text-muted-foreground">BPO Financeiro</p>
          </div>
        </div>
        <nav className="flex-1 space-y-4 overflow-y-auto px-3 pb-4">
          {navGroups.map((group) => (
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
            <span className="hidden text-xs text-muted-foreground md:inline">{client.city}</span>
            <div className="ml-auto flex items-center gap-3">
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
              <div className="flex size-9 items-center justify-center rounded-full bg-secondary text-xs font-semibold">
                IP
              </div>
            </div>
          </div>
          <nav className="flex gap-1 overflow-x-auto border-t border-border px-2 py-1 lg:hidden">
            {nav.map((item) => (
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
          {children}
        </main>
      </div>
    </div>
  );
}