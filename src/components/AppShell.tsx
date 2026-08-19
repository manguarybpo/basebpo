import { useState, useEffect, type ReactNode } from "react";
import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeftRight,
  Barcode,
  Bell,
  Boxes,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  FileBarChart,
  FileSignature,
  GaugeCircle,
  Landmark,
  Layers,
  LayoutDashboard,
  Leaf,
  LineChart,
  Lock,
  LogOut,
  Moon,
  ReceiptText,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sprout,
  Sun,
  Tags,
  Truck,
  Users,
} from "lucide-react";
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
  const { client, clients, setClientId, chosen, segment } = useActiveClient();
  const { user, can } = useSession();
  const { theme, toggleTheme } = useTheme();
  const { loading: authLoading, session, signOut, fullName, isMaster, user: authUser } = useAuth();
  const accountEmail = authUser?.email ?? "";
  const navigate = useNavigate();

  // Controle dos grupos abertos/fechados no Accordion
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    operacional: true,
    documentos: false,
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
        { to: "/lancamentos", label: "Lançamentos (Pagar/Receber)", icon: ArrowLeftRight, module: "lancamentos" },
        { to: "/conciliacao", label: "Conciliação Bancária", icon: Landmark, module: "conciliacao" },
        { to: "/safras", label: "Safras & Glebas", icon: Sprout, module: "safras", segments: ["agro"] },
        { to: "/calendario", label: "Agenda Financeira", icon: CalendarDays, module: "calendario" },
      ],
    },
    {
      id: "documentos",
      label: "Documentos & Obrigações",
      icon: ReceiptText,
      items: [
        { to: "/obrigacoes", label: "Obrigações Financeiras", icon: ClipboardList, module: "obrigacoes" },
        { to: "/notas-fiscais", label: "Notas Fiscais (NFe)", icon: ReceiptText, module: "notas-fiscais" },
        { to: "/boletos", label: "Boletos Bancários", icon: Barcode, module: "boletos" },
        { to: "/contratos", label: "Contratos & Barter", icon: FileSignature, module: "contratos" },
        { to: "/documentos", label: "Leitor IA de Documentos", icon: Sparkles, module: "documentos" },
      ],
    },
    {
      id: "analise",
      label: "Análise & Relatórios",
      icon: LineChart,
      items: [
        { to: "/fluxo-de-caixa", label: "Fluxo de Caixa", icon: LineChart, module: "fluxo" },
        { to: "/dre", label: "DRE Gerencial", icon: FileBarChart, module: "dre" },
      ],
    },
    {
      id: "cadastros",
      label: "Cadastros Base",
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
        { to: "/permissoes", label: "Permissões de Acesso", icon: SlidersHorizontal, module: "permissoes", adminOnly: true },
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

  // Se nenhum cliente foi selecionado ainda, exibe a tela limpa de seleção
  if (!chosen) return <ClientPicker />;

  return (
    <div className="min-h-screen bg-background">
      {/* SIDEBAR LATERAL COM ACCORDION */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar lg:flex z-30">
        {/* Marca / Logo */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-sidebar-border px-5">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex size