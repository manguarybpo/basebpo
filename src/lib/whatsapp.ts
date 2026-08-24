import { brl, dateBR } from "@/lib/format";

export type ClientContactPreferences = {
  clientId: string;
  primaryChannel: "whatsapp" | "email" | "ambos";
  phone: string;
  email: string;
  optOutWhatsApp: boolean;
  optOutEmail: boolean;
};

export type NoticeHistoryItem = {
  id: string;
  clientId: string;
  recipientName: string;
  recipientContact: string;
  channel: "WhatsApp" | "E-mail";
  title: string;
  amount: number;
  due: string;
  sentAt: string;
  status: "Entregue" | "Enviado" | "Bloqueado por Opt-out";
  docUrl?: string | undefined;
};

export const DEFAULT_TEMPLATE = 
`*Olá, {cliente}! Lembrete do BPO Flow:*

📄 *Compromisso:* {titulo}
{imovel_tag}💰 *Valor:* {valor}
📅 *Vencimento:* {vencimento} ({dias_restantes})
🏷️ *Categoria:* {categoria}
📌 *Status:* {status}
{linha_digitavel_tag}
{link_documento_tag}
_Por favor, realize o pagamento até a data de vencimento e nos envie o comprovante._`;

export function renderNoticeTemplate(
  template: string,
  data: {
    clientName: string;
    title: string;
    amount: number;
    due: string;
    category?: string | undefined;
    status?: string | undefined;
    propertyName?: string | undefined;
    code?: string | undefined;
    docUrl?: string | undefined;
  }
): string {
  const {
    clientName,
    title,
    amount,
    due,
    category = "Geral",
    status = "Pendente",
    propertyName,
    code,
    docUrl,
  } = data;

  const today = new Date().toISOString().slice(0, 10);
  let diasRestantes = "vence hoje";
  if (due > today) {
    const diff = Math.ceil((new Date(due).getTime() - new Date(today).getTime()) / (1000 * 60 * 60 * 24));
    diasRestantes = `vence em ${diff} ${diff === 1 ? "dia" : "dias"}`;
  } else if (due < today) {
    const diff = Math.ceil((new Date(today).getTime() - new Date(due).getTime()) / (1000 * 60 * 60 * 24));
    diasRestantes = `em atraso há ${diff} ${diff === 1 ? "dia" : "dias"}`;
  }

  return template
    .replace(/{cliente}/g, clientName)
    .replace(/{titulo}/g, title)
    .replace(/{valor}/g, brl(amount))
    .replace(/{vencimento}/g, dateBR(due))
    .replace(/{dias_restantes}/g, diasRestantes)
    .replace(/{categoria}/g, category)
    .replace(/{status}/g, status.toUpperCase())
    .replace(/{imovel_tag}/g, propertyName ? `🏢 *Imóvel:* ${propertyName}\n` : "")
    .replace(/{imovel}/g, propertyName || "")
    .replace(/{linha_digitavel_tag}/g, code ? `🔢 *Linha Digitável:* \`${code}\`\n` : "")
    .replace(/{linha_digitavel}/g, code || "")
    .replace(/{link_documento_tag}/g, docUrl ? `📎 *2ª Via do Boleto:* ${docUrl}\n` : "")
    .replace(/{link_documento}/g, docUrl || "");
}

export function openWhatsApp(payload: {
  clientName: string;
  title: string;
  amount: number;
  due: string;
  category?: string | undefined;
  status?: string | undefined;
  phone?: string | undefined;
  propertyName?: string | undefined;
  code?: string | undefined;
  docUrl?: string | undefined;
}) {
  const text = renderNoticeTemplate(DEFAULT_TEMPLATE, payload);
  const cleanPhone = payload.phone?.replace(/\D/g, "");

  if (cleanPhone) {
    const fullPhone = cleanPhone.startsWith("55") ? cleanPhone : `55${cleanPhone}`;
    window.open(`https://wa.me/${fullPhone}?text=${encodeURIComponent(text)}`, "_blank");
  } else {
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  }
}
