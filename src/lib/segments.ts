export type SegmentId = "agro" | "comercio" | "servicos" | "industria" | "saude" | "pessoal";

export type Segment = {
  id: SegmentId;
  label: string;
  /** Nome do produto exibido no header/sidebar para este nicho */
  brand: string;
  tagline: string;
  /** módulos específicos do nicho */
  extraModules: string[];
  /** mostra painel de cotações de commodities */
  showCommodities: boolean;
  /** termos usados nas telas */
  terms: { costCenter: string; unit: string; operation: string };
  accent: string;
};

export const segments: Record<SegmentId, Segment> = {
  agro: {
    id: "agro",
    label: "Agronegócio",
    brand: "BPO Flow · Agro",
    tagline: "Safras, glebas e commodities",
    extraModules: ["safras"],
    showCommodities: true,
    terms: { costCenter: "Gleba / Talhão", unit: "hectare", operation: "Safra" },
    accent: "text-success",
  },
  comercio: {
    id: "comercio",
    label: "Comércio / Varejo",
    brand: "BPO Flow · Varejo",
    tagline: "Estoque, margem e giro",
    extraModules: [],
    showCommodities: false,
    terms: { costCenter: "Loja / Filial", unit: "loja", operation: "Período" },
    accent: "text-info",
  },
  servicos: {
    id: "servicos",
    label: "Serviços",
    brand: "BPO Flow · Serviços",
    tagline: "Projetos, horas e contratos",
    extraModules: [],
    showCommodities: false,
    terms: { costCenter: "Projeto", unit: "projeto", operation: "Contrato" },
    accent: "text-primary",
  },
  industria: {
    id: "industria",
    label: "Indústria",
    brand: "BPO Flow · Indústria",
    tagline: "Linhas de produção e custo fabril",
    extraModules: [],
    showCommodities: false,
    terms: { costCenter: "Linha de produção", unit: "linha", operation: "Ordem de produção" },
    accent: "text-warning",
  },
  saude: {
    id: "saude",
    label: "Saúde / Clínicas",
    brand: "BPO Flow · Saúde",
    tagline: "Convênios, repasses e unidades",
    extraModules: [],
    showCommodities: false,
    terms: { costCenter: "Unidade / Especialidade", unit: "unidade", operation: "Competência" },
    accent: "text-accent",
  },
  pessoal: {
    id: "pessoal",
    label: "Finanças pessoais e da casa",
    brand: "BPO Flow · Pessoal",
    tagline: "Orçamento da família, contas da casa e metas",
    extraModules: [],
    showCommodities: false,
    terms: { costCenter: "Área da vida / Casa", unit: "pessoa", operation: "Mês" },
    accent: "text-info",
  },
};

export const segmentList = Object.values(segments);