export type Contract = {
  id: string;
  clientId: string;
  number: string;
  title: string;
  counterparty: string;
  type: "receita" | "despesa";
  start: string;
  end: string;
  amount: number;
  cycle: "Mensal" | "Trimestral" | "Anual" | "Único";
  status: "vigente" | "vencendo" | "encerrado";
  indexer: string;
  file: string;
};

export const contracts: Contract[] = [
  {
    id: "ct1",
    clientId: "faz-santa-rita",
    number: "CTR-8842",
    title: "Arrendamento Gleba Norte",
    counterparty: "Espólio Almeida",
    type: "despesa",
    start: "2025-09-01",
    end: "2026-08-31",
    amount: 397200,
    cycle: "Anual",
    status: "vencendo",
    indexer: "3.000 sc soja",
    file: "contrato-arrendamento.pdf",
  },
  {
    id: "ct2",
    clientId: "faz-santa-rita",
    number: "CTR-9120",
    title: "Venda antecipada de soja",
    counterparty: "Cargill Agrícola",
    type: "receita",
    start: "2026-01-15",
    end: "2026-12-20",
    amount: 926800,
    cycle: "Único",
    status: "vigente",
    indexer: "7.000 sc soja",
    file: "contrato-cargill.pdf",
  },
  {
    id: "ct3",
    clientId: "mercantil-boa-praca",
    number: "CTR-3301",
    title: "Locação da loja Centro",
    counterparty: "Imobiliária Boa Vista",
    type: "despesa",
    start: "2024-03-01",
    end: "2027-02-28",
    amount: 18500,
    cycle: "Mensal",
    status: "vigente",
    indexer: "IGP-M",
    file: "locacao-centro.pdf",
  },
  {
    id: "ct4",
    clientId: "mercantil-boa-praca",
    number: "CTR-3312",
    title: "Fornecimento mercearia",
    counterparty: "Distribuidora Sol",
    type: "despesa",
    start: "2025-06-01",
    end: "2026-05-31",
    amount: 92400,
    cycle: "Mensal",
    status: "vencendo",
    indexer: "—",
    file: "fornecimento-sol.pdf",
  },
  {
    id: "ct5",
    clientId: "ana-farias-design",
    number: "CTR-0442",
    title: "Retainer de design — Agência Norte",
    counterparty: "Agência Norte",
    type: "receita",
    start: "2026-02-01",
    end: "2027-01-31",
    amount: 7800,
    cycle: "Mensal",
    status: "vigente",
    indexer: "IPCA",
    file: "retainer-agencia-norte.pdf",
  },
  {
    id: "ct6",
    clientId: "metalur-tocantins",
    number: "CTR-7781",
    title: "Fornecimento de aço laminado",
    counterparty: "Siderúrgica Vale Norte",
    type: "despesa",
    start: "2025-11-01",
    end: "2026-10-31",
    amount: 640000,
    cycle: "Trimestral",
    status: "vigente",
    indexer: "Dólar PTAX",
    file: "aco-laminado.pdf",
  },
  {
    id: "ct7",
    clientId: "veterinaria-campo",
    number: "CTR-5510",
    title: "Convênio plano pet",
    counterparty: "PetSaúde Convênios",
    type: "receita",
    start: "2025-01-01",
    end: "2026-12-31",
    amount: 32000,
    cycle: "Mensal",
    status: "vigente",
    indexer: "—",
    file: "convenio-petsaude.pdf",
  },
  {
    id: "ct8",
    clientId: "prod-jm-oliveira",
    number: "CTR-2210",
    title: "Custeio agrícola 25/26",
    counterparty: "Banco do Brasil",
    type: "despesa",
    start: "2025-10-01",
    end: "2026-09-30",
    amount: 1216000,
    cycle: "Mensal",
    status: "vigente",
    indexer: "CDI + 3%",
    file: "custeio-bb.pdf",
  },
];

export type Nfe = {
  id: string;
  clientId: string;
  number: string;
  kind: "entrada" | "saida";
  model: "NF-e" | "NFS-e" | "NFP-e";
  partner: string;
  issued: string;
  amount: number;
  tax: number;
  status: "autorizada" | "pendente" | "cancelada";
  file: string;
};

export const nfes: Nfe[] = [
  {
    id: "nf1",
    clientId: "faz-santa-rita",
    number: "1192",
    kind: "entrada",
    model: "NF-e",
    partner: "AgroInsumos LTDA",
    issued: "2026-08-12",
    amount: 218400,
    tax: 24120,
    status: "autorizada",
    file: "nf-1192.pdf",
  },
  {
    id: "nf2",
    clientId: "faz-santa-rita",
    number: "8842",
    kind: "saida",
    model: "NFP-e",
    partner: "Cargill Agrícola",
    issued: "2026-08-17",
    amount: 926800,
    tax: 12400,
    status: "autorizada",
    file: "nf-8842.pdf",
  },
  {
    id: "nf3",
    clientId: "mercantil-boa-praca",
    number: "22190",
    kind: "entrada",
    model: "NF-e",
    partner: "Distribuidora Sol",
    issued: "2026-08-14",
    amount: 92400,
    tax: 16632,
    status: "pendente",
    file: "nf-22190.pdf",
  },
  {
    id: "nf4",
    clientId: "mercantil-boa-praca",
    number: "22194",
    kind: "saida",
    model: "NF-e",
    partner: "Consumidor final (cupom)",
    issued: "2026-08-16",
    amount: 148200,
    tax: 26676,
    status: "autorizada",
    file: "nf-22194.pdf",
  },
  {
    id: "nf5",
    clientId: "ana-farias-design",
    number: "118",
    kind: "saida",
    model: "NFS-e",
    partner: "Agência Norte",
    issued: "2026-08-05",
    amount: 7800,
    tax: 390,
    status: "autorizada",
    file: "nfse-118.pdf",
  },
  {
    id: "nf6",
    clientId: "metalur-tocantins",
    number: "44120",
    kind: "entrada",
    model: "NF-e",
    partner: "Siderúrgica Vale Norte",
    issued: "2026-08-10",
    amount: 640000,
    tax: 115200,
    status: "autorizada",
    file: "nf-44120.pdf",
  },
  {
    id: "nf7",
    clientId: "veterinaria-campo",
    number: "902",
    kind: "saida",
    model: "NFS-e",
    partner: "PetSaúde Convênios",
    issued: "2026-08-01",
    amount: 32000,
    tax: 1600,
    status: "autorizada",
    file: "nfse-902.pdf",
  },
  {
    id: "nf8",
    clientId: "prod-jm-oliveira",
    number: "771",
    kind: "saida",
    model: "NFP-e",
    partner: "Cerealista Sorriso",
    issued: "2026-08-09",
    amount: 185250,
    tax: 2780,
    status: "pendente",
    file: "nfpe-771.pdf",
  },
];

export type Boleto = {
  id: string;
  clientId: string;
  bank: string;
  payee: string;
  digitable: string;
  due: string;
  amount: number;
  status: "a_pagar" | "pago" | "vencido";
  file: string;
};

export const boletos: Boleto[] = [
  {
    id: "bo1",
    clientId: "faz-santa-rita",
    bank: "Sicredi",
    payee: "AgroInsumos LTDA",
    digitable: "74891.12345 67890.123456 78901.234567 8 99110000218400",
    due: "2026-08-12",
    amount: 218400,
    status: "vencido",
    file: "boleto-agroinsumos.pdf",
  },
  {
    id: "bo2",
    clientId: "faz-santa-rita",
    bank: "Banco do Brasil",
    payee: "Enel Goiás",
    digitable: "00190.00009 03123.456780 12345.678901 4 99110000014320",
    due: "2026-08-17",
    amount: 14320.55,
    status: "a_pagar",
    file: "boleto-enel.pdf",
  },
  {
    id: "bo3",
    clientId: "mercantil-boa-praca",
    bank: "Itaú",
    payee: "Imobiliária Boa Vista",
    digitable: "34191.09008 12345.678901 23456.789012 3 99110000018500",
    due: "2026-08-18",
    amount: 18500,
    status: "a_pagar",
    file: "boleto-locacao.pdf",
  },
  {
    id: "bo4",
    clientId: "mercantil-boa-praca",
    bank: "Itaú",
    payee: "Distribuidora Sol",
    digitable: "34191.09008 55512.678901 23456.789012 9 99110000092400",
    due: "2026-08-22",
    amount: 92400,
    status: "a_pagar",
    file: "boleto-sol.pdf",
  },
  {
    id: "bo5",
    clientId: "ana-farias-design",
    bank: "Nubank",
    payee: "Prefeitura de Palmas — ISS",
    digitable: "26090.00009 12345.678901 23456.789012 1 99110000000390",
    due: "2026-08-20",
    amount: 390,
    status: "a_pagar",
    file: "boleto-iss.pdf",
  },
  {
    id: "bo6",
    clientId: "metalur-tocantins",
    bank: "Bradesco",
    payee: "Siderúrgica Vale Norte",
    digitable: "23790.00009 88812.678901 23456.789012 7 99110000640000",
    due: "2026-08-19",
    amount: 640000,
    status: "a_pagar",
    file: "boleto-side.pdf",
  },
  {
    id: "bo7",
    clientId: "metalur-tocantins",
    bank: "Bradesco",
    payee: "Energisa Tocantins",
    digitable: "23790.00009 44412.678901 23456.789012 2 99110000088900",
    due: "2026-08-11",
    amount: 88900,
    status: "vencido",
    file: "boleto-energisa.pdf",
  },
  {
    id: "bo8",
    clientId: "veterinaria-campo",
    bank: "Itaú",
    payee: "Imobiliária Central",
    digitable: "34191.09008 33312.678901 23456.789012 5 99110000008600",
    due: "2026-08-17",
    amount: 8600,
    status: "pago",
    file: "boleto-aluguel.pdf",
  },
  {
    id: "bo9",
    clientId: "prod-jm-oliveira",
    bank: "Banco do Brasil",
    payee: "Banco do Brasil — custeio",
    digitable: "00190.00009 77712.678901 23456.789012 8 99110000152000",
    due: "2026-08-17",
    amount: 152000,
    status: "a_pagar",
    file: "boleto-custeio.pdf",
  },
];

export type ObligationDoc = { name: string; kind: "boleto" | "nf" | "guia" | "outro" };

export type Obligation = {
  id: string;
  clientId: string;
  title: string;
  category: "Tributo" | "Folha" | "Fornecedor" | "Financiamento" | "Taxa";
  competence: string;
  due: string;
  amount: number;
  status: "pendente" | "aprovado" | "pago" | "atrasado";
  responsible: string;
  visibleToClient: boolean;
  docs: ObligationDoc[];
  clientApprovedAt?: string;
};

export const initialObligations: Obligation[] = [
  {
    id: "ob1",
    clientId: "faz-santa-rita",
    title: "ITR — parcela 8",
    category: "Tributo",
    competence: "08/2026",
    due: "2026-08-28",
    amount: 6120.4,
    status: "pendente",
    responsible: "Marina Souza",
    visibleToClient: true,
    docs: [{ name: "guia-itr-08.pdf", kind: "guia" }],
  },
  {
    id: "ob2",
    clientId: "faz-santa-rita",
    title: "Fornecedor AgroInsumos — NF 1192",
    category: "Fornecedor",
    competence: "08/2026",
    due: "2026-08-12",
    amount: 218400,
    status: "atrasado",
    responsible: "Marina Souza",
    visibleToClient: true,
    docs: [
      { name: "boleto-agroinsumos.pdf", kind: "boleto" },
      { name: "nf-1192.pdf", kind: "nf" },
    ],
  },
  {
    id: "ob3",
    clientId: "faz-santa-rita",
    title: "Folha de pagamento — agosto",
    category: "Folha",
    competence: "08/2026",
    due: "2026-09-05",
    amount: 78000,
    status: "aprovado",
    responsible: "Iago Pereira",
    visibleToClient: false,
    docs: [],
  },
  {
    id: "ob4",
    clientId: "mercantil-boa-praca",
    title: "Simples Nacional (DAS)",
    category: "Tributo",
    competence: "07/2026",
    due: "2026-08-20",
    amount: 21430.9,
    status: "pendente",
    responsible: "Marina Souza",
    visibleToClient: true,
    docs: [{ name: "das-072026.pdf", kind: "guia" }],
  },
  {
    id: "ob5",
    clientId: "mercantil-boa-praca",
    title: "Aluguel loja Centro",
    category: "Fornecedor",
    competence: "08/2026",
    due: "2026-08-18",
    amount: 18500,
    status: "aprovado",
    responsible: "Marina Souza",
    visibleToClient: true,
    docs: [{ name: "boleto-locacao.pdf", kind: "boleto" }],
  },
  {
    id: "ob6",
    clientId: "ana-farias-design",
    title: "ISS sobre NFS-e 118",
    category: "Tributo",
    competence: "08/2026",
    due: "2026-08-20",
    amount: 390,
    status: "pendente",
    responsible: "Marina Souza",
    visibleToClient: true,
    docs: [
      { name: "boleto-iss.pdf", kind: "boleto" },
      { name: "nfse-118.pdf", kind: "nf" },
    ],
  },
  {
    id: "ob7",
    clientId: "metalur-tocantins",
    title: "Energisa — unidade fabril",
    category: "Taxa",
    competence: "08/2026",
    due: "2026-08-11",
    amount: 88900,
    status: "atrasado",
    responsible: "Iago Pereira",
    visibleToClient: true,
    docs: [{ name: "boleto-energisa.pdf", kind: "boleto" }],
  },
  {
    id: "ob8",
    clientId: "metalur-tocantins",
    title: "Siderúrgica Vale Norte — NF 44120",
    category: "Fornecedor",
    competence: "08/2026",
    due: "2026-08-19",
    amount: 640000,
    status: "pendente",
    responsible: "Iago Pereira",
    visibleToClient: true,
    docs: [
      { name: "boleto-side.pdf", kind: "boleto" },
      { name: "nf-44120.pdf", kind: "nf" },
    ],
  },
  {
    id: "ob9",
    clientId: "prod-jm-oliveira",
    title: "Custeio BB — parcela 4/8",
    category: "Financiamento",
    competence: "08/2026",
    due: "2026-08-17",
    amount: 152000,
    status: "aprovado",
    responsible: "Marina Souza",
    visibleToClient: true,
    docs: [{ name: "boleto-custeio.pdf", kind: "boleto" }],
  },
  {
    id: "ob10",
    clientId: "veterinaria-campo",
    title: "Aluguel clínica",
    category: "Fornecedor",
    competence: "08/2026",
    due: "2026-08-17",
    amount: 8600,
    status: "pago",
    responsible: "Marina Souza",
    visibleToClient: true,
    docs: [{ name: "boleto-aluguel.pdf", kind: "boleto" }],
  },
];

export type TaskColumn = "backlog" | "hoje" | "andamento" | "revisao" | "concluido";

export const taskColumns: { id: TaskColumn; label: string }[] = [
  { id: "backlog", label: "Backlog" },
  { id: "hoje", label: "Para hoje" },
  { id: "andamento", label: "Em andamento" },
  { id: "revisao", label: "Em revisão" },
  { id: "concluido", label: "Concluído" },
];

export type Task = {
  id: string;
  clientId: string;
  title: string;
  column: TaskColumn;
  due: string;
  owner: string;
  priority: "alta" | "media" | "baixa";
  tag: string;
};

export const initialTasks: Task[] = [
  {
    id: "t1",
    clientId: "faz-santa-rita",
    title: "Importar OFX Sicredi de agosto",
    column: "hoje",
    due: "2026-08-17",
    owner: "Marina",
    priority: "alta",
    tag: "Conciliação",
  },
  {
    id: "t2",
    clientId: "faz-santa-rita",
    title: "Conferir NF 1192 x boleto AgroInsumos",
    column: "andamento",
    due: "2026-08-17",
    owner: "Marina",
    priority: "alta",
    tag: "Documentos",
  },
  {
    id: "t3",
    clientId: "faz-santa-rita",
    title: "Fechar DRE de julho",
    column: "revisao",
    due: "2026-08-19",
    owner: "Iago",
    priority: "media",
    tag: "Relatórios",
  },
  {
    id: "t4",
    clientId: "mercantil-boa-praca",
    title: "Emitir DAS competência 07/2026",
    column: "hoje",
    due: "2026-08-18",
    owner: "Marina",
    priority: "alta",
    tag: "Tributos",
  },
  {
    id: "t5",
    clientId: "mercantil-boa-praca",
    title: "Cadastrar contrato de locação renovado",
    column: "backlog",
    due: "2026-08-24",
    owner: "Marina",
    priority: "baixa",
    tag: "Contratos",
  },
  {
    id: "t6",
    clientId: "ana-farias-design",
    title: "Enviar NFS-e 118 ao cliente",
    column: "concluido",
    due: "2026-08-06",
    owner: "Marina",
    priority: "media",
    tag: "Documentos",
  },
  {
    id: "t7",
    clientId: "metalur-tocantins",
    title: "Renegociar boleto Energisa vencido",
    column: "andamento",
    due: "2026-08-17",
    owner: "Iago",
    priority: "alta",
    tag: "Financeiro",
  },
  {
    id: "t8",
    clientId: "metalur-tocantins",
    title: "Rateio de custo fabril por linha",
    column: "backlog",
    due: "2026-08-27",
    owner: "Iago",
    priority: "media",
    tag: "Custos",
  },
  {
    id: "t9",
    clientId: "prod-jm-oliveira",
    title: "Baixar parcela 4/8 custeio BB",
    column: "hoje",
    due: "2026-08-17",
    owner: "Marina",
    priority: "alta",
    tag: "Financeiro",
  },
  {
    id: "t10",
    clientId: "veterinaria-campo",
    title: "Arquivar comprovante de aluguel",
    column: "concluido",
    due: "2026-08-17",
    owner: "Marina",
    priority: "baixa",
    tag: "Documentos",
  },
];
