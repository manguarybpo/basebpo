export type RecurringExpense = {
  id: string;
  propertyId: string;
  label: string;
  category: string;
  amount: number;
  /** dia do vencimento no mês */
  dueDay: number;
  frequency: "mensal" | "bimestral" | "trimestral" | "semestral" | "anual";
  supplier: string;
  active: boolean;
};

export type Property = {
  id: string;
  clientId: string;
  name: string;
  kind: "urbano" | "rural" | "comercial" | "galpao";
  usage: "proprio" | "locado" | "alugado_a_terceiros";
  address: string;
  city: string;
  uf: string;
  area: number; // m² ou ha
  areaUnit: "m2" | "ha";
  registration: string; // matrícula
  acquisitionValue: number;
  marketValue: number;
};

export type Asset = {
  id: string;
  clientId: string;
  name: string;
  category: string;
  tag: string; // plaqueta / patrimônio
  acquiredAt: string;
  acquisitionValue: number;
  depreciationYears: number;
  location: string;
  status: "ativo" | "manutencao" | "baixado";
};

export type StockItem = {
  id: string;
  clientId: string;
  sku: string;
  name: string;
  unit: string;
  quantity: number;
  minQuantity: number;
  unitCost: number;
  location: string;
};

export const frequencyLabel: Record<RecurringExpense["frequency"], string> = {
  mensal: "Mensal",
  bimestral: "Bimestral",
  trimestral: "Trimestral",
  semestral: "Semestral",
  anual: "Anual",
};

export const propertyKindLabel: Record<Property["kind"], string> = {
  urbano: "Imóvel urbano",
  rural: "Imóvel rural",
  comercial: "Ponto comercial",
  galpao: "Galpão / armazém",
};

export const propertyUsageLabel: Record<Property["usage"], string> = {
  proprio: "Uso próprio",
  locado: "Alugado de terceiros",
  alugado_a_terceiros: "Locado a terceiros",
};

export const expenseCategories = [
  "IPTU / ITR",
  "Condomínio",
  "Energia elétrica",
  "Água / saneamento",
  "Internet / telefonia",
  "Seguro do imóvel",
  "Aluguel",
  "Manutenção predial",
  "Limpeza / jardinagem",
  "Vigilância / monitoramento",
];

/** Multiplicador anual de acordo com a frequência (para custo anualizado). */
export const perYear: Record<RecurringExpense["frequency"], number> = {
  mensal: 12,
  bimestral: 6,
  trimestral: 4,
  semestral: 2,
  anual: 1,
};

export function monthlyCost(e: RecurringExpense) {
  return (e.amount * perYear[e.frequency]) / 12;
}

export function seedProperties(clientId: string): Property[] {
  return [
    {
      id: `${clientId}-im1`,
      clientId,
      name: "Sede administrativa",
      kind: "comercial",
      usage: "locado",
      address: "Av. Central, 1200 — sala 501",
      city: "Palmas",
      uf: "TO",
      area: 180,
      areaUnit: "m2",
      registration: "MAT-45.221",
      acquisitionValue: 0,
      marketValue: 0,
    },
    {
      id: `${clientId}-im2`,
      clientId,
      name: "Área produtiva / depósito",
      kind: "rural",
      usage: "proprio",
      address: "Rodovia TO-050, km 42",
      city: "Porto Nacional",
      uf: "TO",
      area: 320,
      areaUnit: "ha",
      registration: "MAT-12.908",
      acquisitionValue: 4200000,
      marketValue: 6100000,
    },
  ];
}

export function seedExpenses(clientId: string): RecurringExpense[] {
  return [
    { id: `${clientId}-de1`, propertyId: `${clientId}-im1`, label: "Aluguel da sede", category: "Aluguel", amount: 7200, dueDay: 5, frequency: "mensal", supplier: "Imobiliária Central", active: true },
    { id: `${clientId}-de2`, propertyId: `${clientId}-im1`, label: "Condomínio", category: "Condomínio", amount: 980, dueDay: 10, frequency: "mensal", supplier: "Cond. Ed. Central", active: true },
    { id: `${clientId}-de3`, propertyId: `${clientId}-im1`, label: "Energia elétrica", category: "Energia elétrica", amount: 1450, dueDay: 15, frequency: "mensal", supplier: "Energisa", active: true },
    { id: `${clientId}-de4`, propertyId: `${clientId}-im2`, label: "ITR", category: "IPTU / ITR", amount: 8600, dueDay: 30, frequency: "anual", supplier: "Receita Federal", active: true },
    { id: `${clientId}-de5`, propertyId: `${clientId}-im2`, label: "Seguro patrimonial", category: "Seguro do imóvel", amount: 3900, dueDay: 20, frequency: "semestral", supplier: "Porto Seguro", active: true },
  ];
}

export function seedAssets(clientId: string): Asset[] {
  return [
    { id: `${clientId}-bm1`, clientId, name: "Notebook Dell Latitude", category: "Informática", tag: "PAT-0001", acquiredAt: "2024-03-12", acquisitionValue: 7800, depreciationYears: 5, location: "Sede administrativa", status: "ativo" },
    { id: `${clientId}-bm2`, clientId, name: "Caminhonete Hilux", category: "Veículos", tag: "PAT-0002", acquiredAt: "2022-08-01", acquisitionValue: 245000, depreciationYears: 5, location: "Área produtiva", status: "ativo" },
    { id: `${clientId}-bm3`, clientId, name: "Ar-condicionado 24k", category: "Instalações", tag: "PAT-0003", acquiredAt: "2023-11-20", acquisitionValue: 5200, depreciationYears: 10, location: "Sede administrativa", status: "manutencao" },
  ];
}

export function seedStock(clientId: string): StockItem[] {
  return [
    { id: `${clientId}-es1`, clientId, sku: "INS-001", name: "Óleo diesel S10", unit: "L", quantity: 1800, minQuantity: 1000, unitCost: 6.19, location: "Tanque — área produtiva" },
    { id: `${clientId}-es2`, clientId, sku: "MAN-014", name: "Filtro de óleo", unit: "un", quantity: 8, minQuantity: 12, unitCost: 89.9, location: "Almoxarifado" },
    { id: `${clientId}-es3`, clientId, sku: "ADM-002", name: "Papel A4 (resma)", unit: "un", quantity: 34, minQuantity: 10, unitCost: 27.5, location: "Sede administrativa" },
  ];
}

/** Depreciação acumulada linear até hoje. */
export function depreciation(a: Asset) {
  const start = new Date(a.acquiredAt).getTime();
  const years = (Date.now() - start) / (365.25 * 24 * 3600 * 1000);
  const rate = Math.min(Math.max(years / a.depreciationYears, 0), 1);
  const accumulated = a.acquisitionValue * rate;
  return { accumulated, residual: a.acquisitionValue - accumulated };
}
