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
  /** código hierárquico do plano de contas, ex.: 4.01.002 */
  code: string;
  name: string;
  type: "receita" | "despesa";
  /** grupo (categoria pai) do plano de contas */
  group: string;
  /** nome da categoria pai — vazio quando a linha é a própria categoria */
  parent: string;
  dreLine: string;
  active: boolean;
};

/** Plano de contas gerencial padrão do BPO financeiro (categorias e subcategorias). */
export const bpoChart: Array<{
  code: string;
  group: string;
  type: "receita" | "despesa";
  dreLine: string;
  children: string[];
}> = [
  {
    code: "1.01", group: "Receita operacional", type: "receita", dreLine: "Receita bruta",
    children: ["Venda de produtos", "Venda de mercadorias", "Prestação de serviços", "Venda de grãos", "Venda de gado", "Venda de leite", "Arrendamento recebido", "Locação de máquinas"],
  },
  {
    code: "1.02", group: "Outras receitas", type: "receita", dreLine: "Outras receitas",
    children: ["Reembolso de despesas", "Venda de ativo imobilizado", "Descontos obtidos", "Subvenções e prêmios", "Indenizações de seguro", "Sobras e créditos de cooperativa"],
  },
  {
    code: "1.03", group: "Receitas financeiras", type: "receita", dreLine: "Resultado financeiro",
    children: ["Rendimento de aplicações", "Juros recebidos de clientes", "Variação cambial ativa", "Hedge / mercado futuro"],
  },
  {
    code: "2.01", group: "Deduções da receita", type: "despesa", dreLine: "Deduções da receita",
    children: ["Simples Nacional", "ICMS sobre vendas", "ISS sobre serviços", "PIS sobre faturamento", "COFINS sobre faturamento", "Funrural", "Devoluções e cancelamentos", "Descontos incondicionais"],
  },
  {
    code: "3.01", group: "Custos diretos — insumos e mercadorias", type: "despesa", dreLine: "Custos diretos de produção",
    children: ["Matéria-prima", "Mercadoria para revenda", "Fertilizantes", "Defensivos e herbicidas", "Sementes e mudas", "Corretivos e calcário", "Ração e suplementos", "Medicamentos veterinários", "Embalagens", "Frete sobre compras"],
  },
  {
    code: "3.02", group: "Custos diretos — operação", type: "despesa", dreLine: "Custos diretos de produção",
    children: ["Mão de obra direta", "Serviços operacionais terceirizados", "Colheita e plantio terceirizados", "Pulverização aérea", "Secagem e armazenagem", "Arrendamento de área", "Parceria agrícola", "Manutenção de máquinas e implementos", "Peças e ferramentas", "Energia da produção"],
  },
  {
    code: "3.03", group: "Combustíveis e lubrificantes", type: "despesa", dreLine: "Custos diretos de produção",
    children: ["Diesel S10", "Diesel S500", "Gasolina", "Etanol", "Arla 32", "Lubrificantes e graxas", "Filtros", "Combustível de frota administrativa"],
  },
  {
    code: "4.01", group: "Pessoal e encargos", type: "despesa", dreLine: "Despesas com pessoal",
    children: ["Salários", "Pró-labore", "13º salário", "Férias e 1/3 constitucional", "FGTS", "INSS patronal", "Rescisões e verbas trabalhistas", "Horas extras e adicionais", "Autônomos (RPA)", "Estágio e jovem aprendiz", "Comissões de equipe"],
  },
  {
    code: "4.02", group: "Benefícios", type: "despesa", dreLine: "Despesas com pessoal",
    children: ["Vale-transporte", "Vale-refeição e alimentação", "Plano de saúde", "Plano odontológico", "Seguro de vida", "Uniformes e EPIs", "Treinamentos e cursos", "Alojamento e alimentação de equipe"],
  },
  {
    code: "5.01", group: "Ocupação e utilidades", type: "despesa", dreLine: "Despesas administrativas",
    children: ["Aluguel", "Condomínio", "IPTU / ITR", "Energia elétrica", "Água e esgoto", "Telefonia e internet", "Manutenção predial", "Segurança e monitoramento", "Limpeza e conservação"],
  },
  {
    code: "5.02", group: "Administrativas", type: "despesa", dreLine: "Despesas administrativas",
    children: ["Honorários contábeis", "Honorários advocatícios", "Consultorias e assessorias", "Software e assinaturas", "Material de escritório", "Material de copa e limpeza", "Correios, cartório e taxas", "Seguros patrimoniais", "Despesas com TI e equipamentos", "Associações e sindicatos"],
  },
  {
    code: "6.01", group: "Comerciais e marketing", type: "despesa", dreLine: "Despesas comerciais",
    children: ["Marketing e publicidade", "Comissões sobre vendas", "Fretes sobre vendas", "Viagens e hospedagem", "Alimentação e representação", "Feiras, eventos e brindes", "Plataformas e marketplaces"],
  },
  {
    code: "7.01", group: "Veículos e logística", type: "despesa", dreLine: "Despesas administrativas",
    children: ["Manutenção de veículos", "Pneus", "IPVA e licenciamento", "Seguro de veículos", "Pedágio e estacionamento", "Multas de trânsito", "Locação / leasing de veículos", "Rastreamento de frota"],
  },
  {
    code: "8.01", group: "Tributos e taxas", type: "despesa", dreLine: "Impostos e tributos",
    children: ["IRPJ", "CSLL", "IRRF", "Taxas municipais", "Taxas estaduais e ambientais", "Parcelamentos tributários", "Multas e juros fiscais", "Alvarás e licenças"],
  },
  {
    code: "9.01", group: "Despesas financeiras", type: "despesa", dreLine: "Resultado financeiro",
    children: ["Tarifas bancárias", "Juros de empréstimos e financiamentos", "Juros e multas por atraso", "IOF", "Taxas de cartão / maquininha", "Descontos concedidos", "Antecipação de recebíveis", "Variação cambial passiva"],
  },
  {
    code: "10.01", group: "Investimentos e não operacional", type: "despesa", dreLine: "Movimentações não operacionais",
    children: ["Aquisição de imobilizado", "Benfeitorias e construções", "Amortização de principal de dívida", "Aporte de sócios", "Distribuição de lucros", "Empréstimos concedidos", "Transferências entre contas"],
  },
];

/** Expande o plano de contas em linhas (grupo + subcategorias). */
export function buildChart(clientId: string): Category[] {
  const rows: Category[] = [];
  for (const g of bpoChart) {
    rows.push({
      id: `${clientId}-${g.code}`,
      clientId,
      code: g.code,
      name: g.group,
      type: g.type,
      group: g.group,
      parent: "",
      dreLine: g.dreLine,
      active: true,
    });
    g.children.forEach((child, i) => {
      const code = `${g.code}.${String(i + 1).padStart(3, "0")}`;
      rows.push({
        id: `${clientId}-${code}`,
        clientId,
        code,
        name: child,
        type: g.type,
        group: g.group,
        parent: g.group,
        dreLine: g.dreLine,
        active: true,
      });
    });
  }
  return rows;
}

export const initialCategories: Category[] = buildChart("faz-santa-rita");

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
const defaultCostCenters: Omit<CostCenter, "id" | "clientId">[] = [
  { code: "1.01", name: "Operação principal", kind: "produtivo", hectares: 0, criteria: "direto", active: true },
  { code: "2.01", name: "Rateio Indireto", kind: "indireto", hectares: 0, criteria: "manual", active: true },
  { code: "3.01", name: "Administrativo", kind: "administrativo", hectares: 0, criteria: "manual", active: true },
];

export function seedCategories(clientId: string): Category[] {
  return buildChart(clientId);
}

export function seedCostCenters(clientId: string): CostCenter[] {
  return defaultCostCenters.map((c, i) => ({ ...c, id: `${clientId}-cc-${i + 1}`, clientId }));
}
