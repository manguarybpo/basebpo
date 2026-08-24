export type Role = "admin" | "bpo" | "cliente";

export type ModuleId =
  | "cockpit"
  | "painel"
  | "lancamentos"
  | "conciliacao"
  | "safras"
  | "imoveis"
  | "contratos"
  | "notas-fiscais"
  | "boletos"
  | "agenda"
  | "calendario"
  | "portal"
  | "documentos"
  | "obrigacoes"
  | "fluxo"
  | "dre"
  | "clientes"
  | "fornecedores"
  | "categorias"
  | "centros"
  | "permissoes";

export const moduleByPath: Record<string, ModuleId> = {
  "/": "cockpit",
  "/painel": "painel",
  "/lancamentos": "lancamentos",
  "/conciliacao": "conciliacao",
  "/safras": "safras",
  "/imoveis": "imoveis",
  "/contratos": "contratos",
  "/notas-fiscais": "notas-fiscais",
  "/boletos": "boletos",
  "/agenda": "agenda",
  "/calendario": "calendario",
  "/portal": "portal",
  "/documentos": "documentos",
  "/obrigacoes": "obrigacoes",
  "/fluxo-de-caixa": "fluxo",
  "/dre": "dre",
  "/clientes": "clientes",
  "/fornecedores": "fornecedores",
  "/categorias": "categorias",
  "/centros-de-custo": "centros",
  "/permissoes": "permissoes",
  "/auditoria": "permissoes",
};

export const allModules: ModuleId[] = [
  "cockpit",
  "painel",
  "lancamentos",
  "conciliacao",
  "safras",
  "imoveis",
  "contratos",
  "notas-fiscais",
  "boletos",
  "agenda",
  "calendario",
  "portal",
  "documentos",
  "obrigacoes",
  "fluxo",
  "dre",
  "clientes",
  "fornecedores",
  "categorias",
  "centros",
  "permissoes",
];

export const moduleLabel: Record<ModuleId, string> = {
  cockpit: "Painel principal",
  painel: "Painel do operador",
  lancamentos: "Lançamentos",
  conciliacao: "Conciliação",
  safras: "Safras & Glebas",
  imoveis: "Gestão de Imóveis & Bens",
  contratos: "Contratos",
  "notas-fiscais": "Notas fiscais",
  boletos: "Boletos",
  agenda: "Agenda do operador",
  calendario: "Agenda financeira",
  portal: "Portal do cliente",
  documentos: "IA de documentos",
  obrigacoes: "Obrigações financeiras",
  fluxo: "Fluxo de Caixa",
  dre: "DRE Gerencial",
  clientes: "Clientes",
  fornecedores: "Fornecedores",
  categorias: "Categorias",
  centros: "Centros de Custo",
  permissoes: "Permissões de acesso",
};

export const pathByModule: Record<ModuleId, string> = Object.fromEntries(
  Object.entries(moduleByPath).map(([path, mod]) => [mod, path]),
) as Record<ModuleId, string>;

export const moduleGroups: { label: string; modules: ModuleId[] }[] = [
  {
    label: "Operacional",
    modules: ["cockpit", "painel", "lancamentos", "conciliacao", "safras", "agenda", "calendario", "portal"],
  },
  {
    label: "Patrimônio & Ativos",
    modules: ["imoveis"],
  },
  { label: "Documentos & Obrigações", modules: ["contratos", "notas-fiscais", "boletos", "documentos", "obrigacoes"] },
  { label: "Análise", modules: ["fluxo", "dre"] },
  { label: "Cadastros", modules: ["clientes", "fornecedores", "categorias", "centros"] },
  { label: "Administração", modules: ["permissoes"] },
];

export type PermissionMatrix = Record<Role, ModuleId[]>;

export const defaultRolePermissions: PermissionMatrix = {
  admin: allModules,
  bpo: [
    "cockpit",
    "painel",
    "lancamentos",
    "conciliacao",
    "safras",
    "imoveis",
    "clientes",
    "contratos",
    "notas-fiscais",
    "boletos",
    "agenda",
    "calendario",
    "portal",
    "documentos",
    "obrigacoes",
    "fluxo",
    "dre",
    "fornecedores",
    "categorias",
    "centros",
  ],
  cliente: [
    "cockpit",
    "portal",
    "imoveis",
    "agenda",
    "lancamentos",
    "calendario",
    "documentos",
    "obrigacoes",
    "notas-fiscais",
    "boletos",
    "fluxo",
    "dre",
  ],
};

export const lockedForAdmin: ModuleId[] = ["cockpit", "permissoes"];

export const roleLabel: Record<Role, string> = {
  admin: "Administrador",
  bpo: "Operador BPO",
  cliente: "Cliente",
};

export type UserProfile = {
  id: string;
  name: string;
  initials: string;
  email: string;
  role: Role;
  clientIds: string[] | null;
};

export const users: UserProfile[] = [
  {
    id: "u-admin",
    name: "Iago Carvalho Pereira",
    initials: "IP",
    email: "iago.carvalho1@mail.uft.edu.br",
    role: "admin",
    clientIds: null,
  },
  {
    id: "u-bpo",
    name: "Marina Souza",
    initials: "MS",
    email: "marina@bpoflow.com.br",
    role: "bpo",
    clientIds: ["faz-santa-rita", "prod-jm-oliveira", "mercantil-boa-praca", "ana-farias-design"],
  },
  {
    id: "u-cliente",
    name: "João M. Oliveira (PF rural)",
    initials: "JO",
    email: "joao@fazendasrita.com.br",
    role: "cliente",
    clientIds: ["prod-jm-oliveira"],
  },
];

export function canAccess(matrix: PermissionMatrix, role: Role, moduleId: ModuleId): boolean {
  if (role === "admin" && lockedForAdmin.includes(moduleId)) return true;
  return (matrix[role] || []).includes(moduleId);
}
