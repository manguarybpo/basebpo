export type Role = "admin" | "bpo" | "cliente";

export type ModuleId =
  | "cockpit"
  | "lancamentos"
  | "conciliacao"
  | "safras"
  | "contratos"
  | "notas-fiscais"
  | "boletos"
  | "agenda"
  | "obrigacoes"
  | "fluxo"
  | "dre"
  | "clientes"
  | "fornecedores"
  | "categorias"
  | "centros";

export const moduleByPath: Record<string, ModuleId> = {
  "/": "cockpit",
  "/lancamentos": "lancamentos",
  "/conciliacao": "conciliacao",
  "/safras": "safras",
  "/contratos": "contratos",
  "/notas-fiscais": "notas-fiscais",
  "/boletos": "boletos",
  "/agenda": "agenda",
  "/obrigacoes": "obrigacoes",
  "/fluxo-de-caixa": "fluxo",
  "/dre": "dre",
  "/clientes": "clientes",
  "/fornecedores": "fornecedores",
  "/categorias": "categorias",
  "/centros-de-custo": "centros",
};

const all: ModuleId[] = [
  "cockpit", "lancamentos", "conciliacao", "safras", "contratos", "notas-fiscais",
  "boletos", "agenda", "obrigacoes", "fluxo", "dre",
  "clientes", "fornecedores", "categorias", "centros",
];

export const rolePermissions: Record<Role, ModuleId[]> = {
  admin: all,
  bpo: ["cockpit", "lancamentos", "conciliacao", "safras", "contratos", "notas-fiscais", "boletos", "agenda", "obrigacoes", "fluxo", "dre", "fornecedores", "categorias", "centros"],
  cliente: ["cockpit", "lancamentos", "obrigacoes", "notas-fiscais", "boletos", "fluxo", "dre"],
};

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
  /** null = acesso a todos os clientes da carteira */
  clientIds: string[] | null;
};

export const users: UserProfile[] = [
  { id: "u-admin", name: "Iago Pereira", initials: "IP", email: "iago@agrobpo.com.br", role: "admin", clientIds: null },
  { id: "u-bpo", name: "Marina Souza", initials: "MS", email: "marina@bpoflow.com.br", role: "bpo", clientIds: ["faz-santa-rita", "prod-jm-oliveira", "mercantil-boa-praca", "ana-farias-design"] },
  { id: "u-cliente", name: "João M. Oliveira (PF rural)", initials: "JO", email: "joao@fazendasrita.com.br", role: "cliente", clientIds: ["prod-jm-oliveira"] },
  { id: "u-cliente-pj", name: "Mercantil Boa Praça (PJ)", initials: "MB", email: "financeiro@boapraca.com.br", role: "cliente", clientIds: ["mercantil-boa-praca"] },
  { id: "u-cliente-mei", name: "Ana B. Farias (PF)", initials: "AF", email: "ana@anafarias.design", role: "cliente", clientIds: ["ana-farias-design"] },
];

export function canAccess(role: Role, moduleId: ModuleId) {
  return rolePermissions[role].includes(moduleId);
}
