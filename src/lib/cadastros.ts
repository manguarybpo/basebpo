export type PersonKind = "PF" | "PJ" | "RURAL";
export type PartyRole = "cliente" | "fornecedor";

export const personKindLabel: Record<PersonKind, string> = {
  PF: "Pessoa Física",
  PJ: "Pessoa Jurídica",
  RURAL: "Produtor Rural",
};

export type Address = {
  cep: string;
  street: string;
  number: string;
  district: string;
  city: string;
  uf: string;
};

export type Party = {
  id: string;
  /** cadastro pertence a um único cliente do BPO */
  clientId: string;
  role: PartyRole;
  kind: PersonKind;
  name: string;
  tradeName?: string | undefined;
  doc: string;
  /** Inscrição estadual / produtor rural */
  ie?: string | undefined;
  email: string;
  phone: string;
  photo?: string | undefined;
  address: Address;
  active: boolean;
  note?: string | undefined;
};

export const initialParties: Party[] = [
  {
    id: "p1",
    clientId: "faz-santa-rita",
    role: "cliente",
    kind: "RURAL",
    name: "Fazenda Santa Rita",
    tradeName: "Santa Rita Agropecuária",
    doc: "12.345.678/0001-90",
    ie: "PR-10.998.221-4",
    email: "financeiro@santarita.agr.br",
    phone: "(64) 99812-4410",
    address: { cep: "75901-000", street: "Rodovia GO-174, km 12", number: "s/n", district: "Zona Rural", city: "Rio Verde", uf: "GO" },
    active: true,
    note: "Contratos de arrendamento indexados em sacas de soja.",
  },
  {
    id: "p2",
    clientId: "faz-santa-rita",
    role: "cliente",
    kind: "PJ",
    name: "Veterinária Campo Ltda",
    tradeName: "Campo Vet",
    doc: "45.222.111/0001-08",
    ie: "MG-062.114.900",
    email: "contato@campovet.com.br",
    phone: "(34) 3312-7788",
    address: { cep: "38010-200", street: "Av. Leopoldino de Oliveira", number: "1420", district: "Centro", city: "Uberaba", uf: "MG" },
    active: true,
  },
  {
    id: "p3",
    clientId: "faz-santa-rita",
    role: "cliente",
    kind: "PF",
    name: "João M. Oliveira",
    doc: "123.456.789-00",
    email: "joao.oliveira@gmail.com",
    phone: "(66) 98111-2020",
    address: { cep: "78890-000", street: "Rua das Acácias", number: "310", district: "Jardim Primavera", city: "Sorriso", uf: "MT" },
    active: true,
  },
  {
    id: "p4",
    clientId: "faz-santa-rita",
    role: "fornecedor",
    kind: "PJ",
    name: "AgroInsumos LTDA",
    tradeName: "AgroInsumos",
    doc: "07.441.882/0001-55",
    ie: "GO-10.441.882-0",
    email: "vendas@agroinsumos.com.br",
    phone: "(64) 3621-4400",
    address: { cep: "75903-120", street: "Av. Presidente Vargas", number: "980", district: "Industrial", city: "Rio Verde", uf: "GO" },
    active: true,
  },
  {
    id: "p5",
    clientId: "faz-santa-rita",
    role: "fornecedor",
    kind: "RURAL",
    name: "Espólio Almeida",
    doc: "321.998.114-22",
    ie: "PR-22.114.887-1",
    email: "espolio.almeida@uol.com.br",
    phone: "(64) 99700-1188",
    address: { cep: "75901-000", street: "Estrada Vicinal Norte, km 4", number: "s/n", district: "Zona Rural", city: "Rio Verde", uf: "GO" },
    active: true,
    note: "Arrendador da Gleba Norte — 3.000 sc/ano.",
  },
  {
    id: "p6",
    clientId: "faz-santa-rita",
    role: "fornecedor",
    kind: "PJ",
    name: "Posto Trevo Combustíveis",
    doc: "18.220.441/0001-72",
    email: "financeiro@postotrevo.com.br",
    phone: "(64) 3622-9010",
    address: { cep: "75904-010", street: "BR-060, km 402", number: "km 402", district: "Distrito Industrial", city: "Rio Verde", uf: "GO" },
    active: true,
  },
  {
    id: "p7",
    clientId: "faz-santa-rita",
    role: "fornecedor",
    kind: "PF",
    name: "Marcos Ribeiro (autônomo)",
    doc: "998.221.334-10",
    email: "marcos.ribeiro@gmail.com",
    phone: "(64) 98220-3311",
    address: { cep: "75905-330", street: "Rua 12", number: "77", district: "Vila Nova", city: "Rio Verde", uf: "GO" },
    active: false,
    note: "Serviços de manutenção de maquinário.",
  },
];

export type Category = {
  id: string;
  clientId: string;
  name: string;
  type: "receita" | "despesa";
  group: string;
  dreLine: string;
  active: boolean;
};

export const initialCategories: Category[] = [
  { id: "c1", clientId: "faz-santa-rita", name: "Venda de grãos", type: "receita", group: "Receita operacional", dreLine: "Receita bruta", active: true },
  { id: "c2", clientId: "faz-santa-rita", name: "Venda de gado", type: "receita", group: "Receita operacional", dreLine: "Receita bruta", active: true },
  { id: "c3", clientId: "faz-santa-rita", name: "Receita financeira", type: "receita", group: "Não operacional", dreLine: "Resultado financeiro", active: true },
  { id: "c4", clientId: "faz-santa-rita", name: "Insumos", type: "despesa", group: "Custo direto", dreLine: "Custos diretos de produção", active: true },
  { id: "c5", clientId: "faz-santa-rita", name: "Arrendamento", type: "despesa", group: "Custo direto", dreLine: "Custos diretos de produção", active: true },
  { id: "c6", clientId: "faz-santa-rita", name: "Combustível", type: "despesa", group: "Custo direto", dreLine: "Custos diretos de produção", active: true },
  { id: "c7", clientId: "faz-santa-rita", name: "Utilidades", type: "despesa", group: "Administrativo", dreLine: "Despesas administrativas", active: true },
  { id: "c8", clientId: "faz-santa-rita", name: "Pessoal e encargos", type: "despesa", group: "Administrativo", dreLine: "Despesas administrativas", active: true },
  { id: "c9", clientId: "faz-santa-rita", name: "Tarifas bancárias", type: "despesa", group: "Financeiro", dreLine: "Resultado financeiro", active: true },
  { id: "c10", clientId: "faz-santa-rita", name: "Impostos e taxas", type: "despesa", group: "Administrativo", dreLine: "Despesas administrativas", active: false },
];

export type CostCenter = {
  id: string;
  clientId: string;
  code: string;
  name: string;
  kind: "produtivo" | "indireto" | "administrativo";
  hectares: number;
  /** critério de rateio */
  criteria: "hectare" | "direto" | "manual";
  active: boolean;
};

export const initialCostCenters: CostCenter[] = [
  { id: "cc1", clientId: "faz-santa-rita", code: "1.01", name: "Soja 25/26 · Gleba Norte", kind: "produtivo", hectares: 820, criteria: "hectare", active: true },
  { id: "cc2", clientId: "faz-santa-rita", code: "1.02", name: "Milho Safrinha · Gleba Leste", kind: "produtivo", hectares: 540, criteria: "hectare", active: true },
  { id: "cc3", clientId: "faz-santa-rita", code: "1.03", name: "Pecuária · Retiro Sul", kind: "produtivo", hectares: 310, criteria: "hectare", active: true },
  { id: "cc4", clientId: "faz-santa-rita", code: "1.04", name: "Algodão · Gleba Oeste", kind: "produtivo", hectares: 260, criteria: "hectare", active: true },
  { id: "cc5", clientId: "faz-santa-rita", code: "2.01", name: "Rateio Indireto", kind: "indireto", hectares: 0, criteria: "hectare", active: true },
  { id: "cc6", clientId: "faz-santa-rita", code: "3.01", name: "Administrativo", kind: "administrativo", hectares: 0, criteria: "manual", active: true },
];
/** Cadastros padrão criados para cada novo cliente do BPO (dados individuais por cliente). */
const defaultCategories: Omit<Category, "id" | "clientId">[] = [
  { name: "Receita de vendas", type: "receita", group: "Receita operacional", dreLine: "Receita bruta", active: true },
  { name: "Receita de serviços", type: "receita", group: "Receita operacional", dreLine: "Receita bruta", active: true },
  { name: "Receita financeira", type: "receita", group: "Não operacional", dreLine: "Resultado financeiro", active: true },
  { name: "Fornecedores", type: "despesa", group: "Custo direto", dreLine: "Custos diretos de produção", active: true },
  { name: "Ocupação e utilidades", type: "despesa", group: "Administrativo", dreLine: "Despesas administrativas", active: true },
  { name: "Pessoal e encargos", type: "despesa", group: "Administrativo", dreLine: "Despesas administrativas", active: true },
  { name: "Tarifas bancárias", type: "despesa", group: "Financeiro", dreLine: "Resultado financeiro", active: true },
  { name: "Impostos e taxas", type: "despesa", group: "Administrativo", dreLine: "Despesas administrativas", active: true },
];

const defaultCostCenters: Omit<CostCenter, "id" | "clientId">[] = [
  { code: "1.01", name: "Operação principal", kind: "produtivo", hectares: 0, criteria: "direto", active: true },
  { code: "2.01", name: "Rateio Indireto", kind: "indireto", hectares: 0, criteria: "manual", active: true },
  { code: "3.01", name: "Administrativo", kind: "administrativo", hectares: 0, criteria: "manual", active: true },
];

export function seedCategories(clientId: string): Category[] {
  return defaultCategories.map((c, i) => ({ ...c, id: `${clientId}-cat-${i + 1}`, clientId }));
}

export function seedCostCenters(clientId: string): CostCenter[] {
  return defaultCostCenters.map((c, i) => ({ ...c, id: `${clientId}-cc-${i + 1}`, clientId }));
}
