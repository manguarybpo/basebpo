import type { SegmentId } from "./segments";

export type ClientKind = "PF" | "PJ" | "RURAL";

export type Client = {
  id: string;
  name: string;
  doc: string;
  kind: ClientKind;
  segment: SegmentId;
  city: string;
  balance: number;
  pendingRecon: number;
  dueToday: number;
  overdue: number;
  health: "ok" | "atencao" | "critico";
};

export const clients: Client[] = [
  { id: "faz-santa-rita", name: "Fazenda Santa Rita", doc: "12.345.678/0001-90", kind: "RURAL", segment: "agro", city: "Rio Verde / GO", balance: 1284500, pendingRecon: 12, dueToday: 3, overdue: 1, health: "atencao" },
  { id: "agro-coop-cerrado", name: "Coop. Agro Cerrado", doc: "98.765.432/0001-11", kind: "RURAL", segment: "agro", city: "Luís Eduardo Magalhães / BA", balance: 3410200, pendingRecon: 4, dueToday: 1, overdue: 0, health: "ok" },
  { id: "prod-jm-oliveira", name: "João M. Oliveira (Produtor)", doc: "123.456.789-00", kind: "PF", segment: "agro", city: "Sorriso / MT", balance: 187430, pendingRecon: 21, dueToday: 5, overdue: 4, health: "critico" },
  { id: "veterinaria-campo", name: "Veterinária Campo Ltda", doc: "45.222.111/0001-08", kind: "PJ", segment: "saude", city: "Uberaba / MG", balance: 96210, pendingRecon: 2, dueToday: 0, overdue: 0, health: "ok" },
  { id: "mercantil-boa-praca", name: "Mercantil Boa Praça Ltda", doc: "22.784.116/0001-45", kind: "PJ", segment: "comercio", city: "Goiânia / GO", balance: 428900, pendingRecon: 7, dueToday: 2, overdue: 1, health: "atencao" },
  { id: "ana-farias-design", name: "Ana Beatriz Farias (MEI)", doc: "987.654.321-00", kind: "PF", segment: "servicos", city: "Palmas / TO", balance: 38750, pendingRecon: 3, dueToday: 1, overdue: 0, health: "ok" },
  { id: "metalur-tocantins", name: "Metalúrgica Tocantins S/A", doc: "31.900.554/0001-12", kind: "PJ", segment: "industria", city: "Araguaína / TO", balance: 1875300, pendingRecon: 9, dueToday: 4, overdue: 2, health: "critico" },
  { id: "familia-carvalho", name: "Família Carvalho (Pessoal)", doc: "456.789.123-00", kind: "PF", segment: "pessoal", city: "Palmas / TO", balance: 24380, pendingRecon: 5, dueToday: 2, overdue: 1, health: "atencao" },
];

export type Commodity = {
  id: string;
  name: string;
  unit: string;
  price: number;
  change: number;
};

export const commodities: Commodity[] = [
  { id: "soja", name: "Soja", unit: "saca 60kg", price: 132.4, change: 1.8 },
  { id: "milho", name: "Milho", unit: "saca 60kg", price: 61.75, change: -0.9 },
  { id: "boi", name: "Boi Gordo", unit: "arroba", price: 318.5, change: 0.4 },
  { id: "algodao", name: "Algodão", unit: "arroba", price: 142.2, change: 2.3 },
];

export type Entry = {
  id: string;
  clientId: string;
  type: "pagar" | "receber";
  description: string;
  counterparty: string;
  category: string;
  costCenter: string;
  due: string;
  amount: number;
  status: "aberto" | "pago" | "atrasado";
  recurring?: string;
  indexed?: { commodity: string; qty: number };
  attachment?: string | undefined;
  isReconciled?: boolean;
  reconciledAccount?: string | undefined;
};

export const entries: Entry[] = [
  { id: "e1", clientId: "faz-santa-rita", type: "pagar", description: "Arrendamento Gleba Norte", counterparty: "Espólio Almeida", category: "Arrendamento", costCenter: "Soja 25/26 · Gleba Norte", due: "2026-08-20", amount: 397200, status: "aberto", indexed: { commodity: "soja", qty: 3000 }, attachment: "contrato-arrendamento.pdf" },
  { id: "e2", clientId: "faz-santa-rita", type: "pagar", description: "Energia elétrica — sede", counterparty: "Enel Goiás", category: "Utilidades", costCenter: "Rateio Indireto", due: "2026-08-17", amount: 14320.55, status: "aberto", recurring: "Mensal", attachment: "fatura-energia.pdf" },
  { id: "e3", clientId: "faz-santa-rita", type: "receber", description: "Venda soja — contrato 8842", counterparty: "Cargill Agrícola", category: "Venda de grãos", costCenter: "Soja 25/26", due: "2026-08-17", amount: 926800, status: "aberto", indexed: { commodity: "soja", qty: 7000 } },
  { id: "e4", clientId: "faz-santa-rita", type: "pagar", description: "Defensivos — pedido 1192", counterparty: "AgroInsumos LTDA", category: "Insumos", costCenter: "Milho Safrinha · Gleba Leste", due: "2026-08-12", amount: 218400, status: "atrasado", attachment: "nf-1192.pdf" },
  { id: "e5", clientId: "faz-santa-rita", type: "pagar", description: "Diesel S10 — 12.000 L", counterparty: "Posto Trevo", category: "Combustível", costCenter: "Rateio Indireto", due: "2026-08-25", amount: 74880, status: "aberto" },
  { id: "e6", clientId: "faz-santa-rita", type: "pagar", description: "Internet rural + telefonia", counterparty: "Conecta Fibra", category: "Utilidades", costCenter: "Administrativo", due: "2026-08-17", amount: 899.9, status: "aberto", recurring: "Mensal" },
  { id: "e7", clientId: "faz-santa-rita", type: "receber", description: "Venda de bezerros (42 cab.)", counterparty: "Frigorífico Vale", category: "Pecuária", costCenter: "Pecuária · Retiro Sul", due: "2026-09-02", amount: 401310, status: "aberto", indexed: { commodity: "boi", qty: 1260 } },
  { id: "e8", clientId: "faz-santa-rita", type: "pagar", description: "IPTU / ITR parcela 8", counterparty: "Receita Federal", category: "Impostos", costCenter: "Administrativo", due: "2026-08-28", amount: 6120.4, status: "aberto", recurring: "Mensal" },
  { id: "e9", clientId: "prod-jm-oliveira", type: "pagar", description: "Custeio agrícola — parcela 4/8", counterparty: "Banco do Brasil", category: "Financiamento", costCenter: "Soja 25/26", due: "2026-08-17", amount: 152000, status: "aberto", recurring: "Mensal" },
  { id: "e10", clientId: "prod-jm-oliveira", type: "receber", description: "Venda milho — lote 22", counterparty: "Cerealista Sorriso", category: "Venda de grãos", costCenter: "Milho Safrinha", due: "2026-08-19", amount: 185250, status: "aberto", indexed: { commodity: "milho", qty: 3000 } },
  { id: "e11", clientId: "agro-coop-cerrado", type: "receber", description: "Rateio serviços cooperados", counterparty: "Cooperados diversos", category: "Serviços", costCenter: "Administrativo", due: "2026-08-21", amount: 342000, status: "aberto" },
  { id: "e12", clientId: "veterinaria-campo", type: "pagar", description: "Aluguel clínica", counterparty: "Imobiliária Central", category: "Aluguel", costCenter: "Administrativo", due: "2026-08-17", amount: 8600, status: "aberto", recurring: "Mensal" },
];

export type BankLine = {
  id: string;
  clientId: string;
  date: string;
  description: string;
  amount: number;
  account: string;
  suggestion?: { entryId: string; label: string; confidence: number } | undefined;
  kind?: "transfer" | "rule" | "manual" | "match" | "import" | string | undefined;
  ruleName?: string | undefined;
};

export const bankLines: BankLine[] = [
  { id: "b1", clientId: "faz-santa-rita", date: "2026-08-17", description: "TED CARGILL AGRICOLA LTDA CTR 8842", amount: 926800, account: "Sicredi · 4412-3", suggestion: { entryId: "e3", label: "Venda soja — contrato 8842", confidence: 98 } },
  { id: "b2", clientId: "faz-santa-rita", date: "2026-08-17", description: "DEB AUT ENEL GOIAS 0817", amount: -14320.55, account: "Sicredi · 4412-3", suggestion: { entryId: "e2", label: "Energia elétrica — sede", confidence: 95 }, kind: "rule", ruleName: "ENEL* → Utilidades" },
  { id: "b3", clientId: "faz-santa-rita", date: "2026-08-16", description: "PIX ENVIADO — FAZENDA SANTA RITA CC 9981", amount: -250000, account: "Sicredi · 4412-3", kind: "transfer" },
  { id: "b4", clientId: "faz-santa-rita", date: "2026-08-16", description: "RENDIMENTO APLIC AUTOMATICA", amount: 3184.22, account: "Sicredi · 4412-3", kind: "rule", ruleName: "RENDIMENTO* → Receita financeira" },
  { id: "b5", clientId: "faz-santa-rita", date: "2026-08-15", description: "PAGTO FORNECEDOR AGROINSUMOS 1192", amount: -218400, account: "Banco do Brasil · 1188-0", suggestion: { entryId: "e4", label: "Defensivos — pedido 1192", confidence: 91 } },
  { id: "b6", clientId: "faz-santa-rita", date: "2026-08-15", description: "TAR PACOTE SERVICOS", amount: -89.9, account: "Banco do Brasil · 1188-0", kind: "rule", ruleName: "TAR* → Tarifas bancárias" },
  { id: "b7", clientId: "faz-santa-rita", date: "2026-08-14", description: "COMPRA CARTAO POSTO TREVO", amount: -6432.1, account: "Banco do Brasil · 1188-0" },
  { id: "b8", clientId: "faz-santa-rita", date: "2026-08-14", description: "DEPOSITO DINHEIRO CX 04", amount: 12500, account: "Sicredi · 4412-3" },
  { id: "b9", clientId: "prod-jm-oliveira", date: "2026-08-17", description: "DEB EMPRESTIMO CUSTEIO PARC 4", amount: -152000, account: "BB · 7712-9", suggestion: { entryId: "e9", label: "Custeio agrícola — parcela 4/8", confidence: 97 } },
  { id: "b10", clientId: "prod-jm-oliveira", date: "2026-08-16", description: "PIX RECEBIDO CEREALISTA SORRISO", amount: 92000, account: "BB · 7712-9" },
  { id: "b11", clientId: "agro-coop-cerrado", date: "2026-08-17", description: "TED COOPERADO 118 MENSALIDADE", amount: 42000, account: "Sicoob · 3301-2" },
  { id: "b12", clientId: "veterinaria-campo", date: "2026-08-17", description: "DEB ALUGUEL IMOB CENTRAL", amount: -8600, account: "Itaú · 2210-4", suggestion: { entryId: "e12", label: "Aluguel clínica", confidence: 96 } },
];

export type Gleba = {
  id: string;
  clientId: string;
  name: string;
  crop: string;
  season: string;
  hectares: number;
  directCost: number;
  revenue: number;
  yieldScHa: number;
};

export const glebas: Gleba[] = [
  { id: "g1", clientId: "faz-santa-rita", name: "Gleba Norte", crop: "Soja", season: "25/26", hectares: 820, directCost: 3980000, revenue: 6210000, yieldScHa: 68 },
  { id: "g2", clientId: "faz-santa-rita", name: "Gleba Leste", crop: "Milho safrinha", season: "25/26", hectares: 540, directCost: 1720000, revenue: 2480000, yieldScHa: 112 },
  { id: "g3", clientId: "faz-santa-rita", name: "Retiro Sul", crop: "Pecuária de corte", season: "25/26", hectares: 310, directCost: 640000, revenue: 980000, yieldScHa: 0 },
  { id: "g4", clientId: "faz-santa-rita", name: "Gleba Oeste", crop: "Algodão", season: "25/26", hectares: 260, directCost: 2140000, revenue: 3020000, yieldScHa: 0 },
  { id: "g5", clientId: "prod-jm-oliveira", name: "Talhão A", crop: "Soja", season: "25/26", hectares: 180, directCost: 820000, revenue: 1310000, yieldScHa: 62 },
  { id: "g6", clientId: "prod-jm-oliveira", name: "Talhão B", crop: "Milho safrinha", season: "25/26", hectares: 140, directCost: 410000, revenue: 590000, yieldScHa: 104 },
  { id: "g7", clientId: "agro-coop-cerrado", name: "Unidade Armazém", crop: "Armazenagem", season: "25/26", hectares: 90, directCost: 980000, revenue: 2210000, yieldScHa: 0 },
  { id: "g8", clientId: "veterinaria-campo", name: "Clínica Centro", crop: "Serviços", season: "2026", hectares: 1, directCost: 320000, revenue: 610000, yieldScHa: 0 },
];

export type CashPoint = { date: string; saldo: number; entradas: number; saidas: number };

export const cashflow: CashPoint[] = [
  { date: "2026-08-17", saldo: 1284500, entradas: 926800, saidas: 173540 },
  { date: "2026-08-18", saldo: 1201400, entradas: 42000, saidas: 125100 },
  { date: "2026-08-19", saldo: 1348900, entradas: 218000, saidas: 70500 },
  { date: "2026-08-20", saldo: 951700, entradas: 0, saidas: 397200 },
  { date: "2026-08-21", saldo: 1093200, entradas: 210000, saidas: 68500 },
  { date: "2026-08-22", saldo: 1041800, entradas: 12000, saidas: 63400 },
  { date: "2026-08-25", saldo: 906920, entradas: 0, saidas: 134880 },
  { date: "2026-08-28", saldo: 1188400, entradas: 390000, saidas: 108520 },
  { date: "2026-09-02", saldo: 1489710, entradas: 401310, saidas: 100000 },
  { date: "2026-09-08", saldo: 1322400, entradas: 60000, saidas: 227310 },
  { date: "2026-09-15", saldo: 1610500, entradas: 480000, saidas: 191900 },
  { date: "2026-09-22", saldo: 1428600, entradas: 90000, saidas: 271900 },
];

export type DreLine = {
  id: string;
  label: string;
  value: number;
  level: 0 | 1;
  kind: "receita" | "custo" | "resultado";
  children?: { desc: string; date: string; value: number; costCenter: string }[];
};

export const dre: DreLine[] = [
  { id: "d0", label: "Receita bruta", value: 12720000, level: 0, kind: "resultado" },
  { id: "d1", label: "Venda de grãos", value: 8690000, level: 1, kind: "receita", children: [
    { desc: "Cargill — contrato 8842", date: "2026-08-17", value: 926800, costCenter: "Soja 25/26" },
    { desc: "ADM — contrato 8710", date: "2026-07-28", value: 4180000, costCenter: "Soja 25/26" },
    { desc: "Cerealista Sorriso — lote 22", date: "2026-07-10", value: 3583200, costCenter: "Milho Safrinha" },
  ] },
  { id: "d2", label: "Algodão em pluma", value: 3020000, level: 1, kind: "receita", children: [
    { desc: "Algodoeira Oeste — fardos 1-320", date: "2026-06-30", value: 3020000, costCenter: "Algodão · Gleba Oeste" },
  ] },
  { id: "d3", label: "Pecuária", value: 1010000, level: 1, kind: "receita", children: [
    { desc: "Frigorífico Vale — 42 cabeças", date: "2026-09-02", value: 401310, costCenter: "Pecuária · Retiro Sul" },
    { desc: "Leilão Regional — 61 cabeças", date: "2026-05-19", value: 608690, costCenter: "Pecuária · Retiro Sul" },
  ] },
  { id: "d4", label: "Custos diretos de produção", value: -6840000, level: 0, kind: "resultado" },
  { id: "d5", label: "Insumos (sementes, defensivos, fertilizantes)", value: -4390000, level: 1, kind: "custo", children: [
    { desc: "AgroInsumos — pedido 1192", date: "2026-08-12", value: -218400, costCenter: "Milho Safrinha · Gleba Leste" },
    { desc: "Fertilizantes Cerrado — NF 8890", date: "2026-06-04", value: -2810000, costCenter: "Soja 25/26 · Gleba Norte" },
    { desc: "Sementes Prime — NF 4412", date: "2026-05-12", value: -1361600, costCenter: "Soja 25/26 · Gleba Norte" },
  ] },
  { id: "d6", label: "Combustível e maquinário", value: -1420000, level: 1, kind: "custo", children: [
    { desc: "Posto Trevo — diesel S10", date: "2026-08-25", value: -74880, costCenter: "Rateio Indireto" },
    { desc: "Manutenção colheitadeira", date: "2026-07-02", value: -345120, costCenter: "Rateio Indireto" },
    { desc: "Diesel safra — consolidado", date: "2026-06-30", value: -1000000, costCenter: "Rateio Indireto" },
  ] },
  { id: "d7", label: "Arrendamento", value: -1030000, level: 1, kind: "custo", children: [
    { desc: "Espólio Almeida — 3.000 sc soja", date: "2026-08-20", value: -397200, costCenter: "Soja 25/26 · Gleba Norte" },
    { desc: "Arrendamento Gleba Oeste", date: "2026-04-20", value: -632800, costCenter: "Algodão · Gleba Oeste" },
  ] },
  { id: "d8", label: "Despesas administrativas", value: -980000, level: 0, kind: "resultado" },
  { id: "d9", label: "Utilidades e ocupação", value: -320000, level: 1, kind: "custo", children: [
    { desc: "Enel Goiás — agosto", date: "2026-08-17", value: -14320, costCenter: "Rateio Indireto" },
    { desc: "Conecta Fibra — agosto", date: "2026-08-17", value: -900, costCenter: "Administrativo" },
    { desc: "Consolidado jan-jul", date: "2026-07-31", value: -304780, costCenter: "Administrativo" },
  ] },
  { id: "d10", label: "Pessoal e encargos", value: -540000, level: 1, kind: "custo", children: [
    { desc: "Folha de pagamento — agosto", date: "2026-08-05", value: -78000, costCenter: "Administrativo" },
    { desc: "Consolidado jan-jul", date: "2026-07-31", value: -462000, costCenter: "Administrativo" },
  ] },
  { id: "d11", label: "Impostos e taxas", value: -120000, level: 1, kind: "custo", children: [
    { desc: "ITR parcela 8", date: "2026-08-28", value: -6120, costCenter: "Administrativo" },
    { desc: "Consolidado tributos", date: "2026-07-31", value: -113880, costCenter: "Administrativo" },
  ] },
  { id: "d12", label: "Resultado operacional", value: 4900000, level: 0, kind: "resultado" },
];

export const totalHectares = (clientId: string) =>
  glebas.filter((g) => g.clientId === clientId).reduce((s, g) => s + g.hectares, 0);