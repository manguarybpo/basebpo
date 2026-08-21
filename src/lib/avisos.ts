import { brl, dateBR } from "@/lib/format";

/** Momento do aviso — define o tom da mensagem enviada ao cliente. */
export type AvisoTiming = "previa" | "hoje" | "atraso" | "documento";

export type AvisoItem = {
  clientName: string;
  title: string;
  amount: number;
  /** ISO yyyy-mm-dd */
  due: string;
  digitable?: string | undefined;
  docName?: string | undefined;
};

export type Contato = { phone: string; email: string };

const CONTACT_KEY = "bpoflow:contatos_aviso";
const HOJE = () => new Date().toISOString().slice(0, 10);

/** Calcula automaticamente o momento do aviso a partir do vencimento. */
export function timingFor(due: string, hasNewDoc = false): AvisoTiming {
  if (hasNewDoc) return "documento";
  const hoje = HOJE();
  if (due < hoje) return "atraso";
  if (due === hoje) return "hoje";
  return "previa";
}

export const timingLabel: Record<AvisoTiming, string> = {
  previa: "Lembrete antecipado",
  hoje: "Vence hoje",
  atraso: "Cobrança de atraso",
  documento: "Novo documento disponível",
};

/** Dias corridos entre hoje e o vencimento (negativo = vencido). */
export function daysUntil(due: string) {
  const ms = new Date(`${due}T00:00:00`).getTime() - new Date(`${HOJE()}T00:00:00`).getTime();
  return Math.round(ms / 86400000);
}

export function buildAvisoMessage(item: AvisoItem, timing: AvisoTiming) {
  const dias = daysUntil(item.due);
  const linhas: string[] = [`Olá, ${item.clientName}!`, ""];

  if (timing === "documento") {
    linhas.push(
      `Um novo documento foi anexado à sua conta: ${item.docName ?? item.title}.`,
      `Valor: ${brl(item.amount)} · Vencimento: ${dateBR(item.due)}.`,
    );
  } else if (timing === "atraso") {
    linhas.push(
      `Identificamos uma obrigação em atraso: ${item.title}.`,
      `Valor: ${brl(item.amount)} · Venceu em ${dateBR(item.due)} (${Math.abs(dias)} dia(s) de atraso).`,
      "Podemos providenciar a segunda via ou o cálculo com juros e multa, se preferir.",
    );
  } else if (timing === "hoje") {
    linhas.push(
      `Sua obrigação ${item.title} vence hoje (${dateBR(item.due)}).`,
      `Valor: ${brl(item.amount)}.`,
    );
  } else {
    linhas.push(
      `Passando para lembrar da obrigação ${item.title}.`,
      `Valor: ${brl(item.amount)} · Vence em ${dateBR(item.due)} (em ${dias} dia(s)).`,
    );
  }

  if (item.digitable) {
    linhas.push("", "Linha digitável:", item.digitable);
  }
  linhas.push("", "Qualquer dúvida é só responder por aqui. Equipe BPO Flow.");
  return linhas.join("\n");
}

export function buildAvisoSubject(item: AvisoItem, timing: AvisoTiming) {
  const prefixo =
    timing === "atraso"
      ? "Obrigação em atraso"
      : timing === "hoje"
        ? "Vence hoje"
        : timing === "documento"
          ? "Novo documento"
          : "Lembrete de vencimento";
  return `${prefixo} — ${item.title} (${brl(item.amount)})`;
}

/** Normaliza o telefone para o formato aceito pelo wa.me (DDI 55 + DDD + número). */
export function toWhatsappNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("55")) return digits;
  return `55${digits}`;
}

export function whatsappUrl(phone: string, message: string) {
  const numero = toWhatsappNumber(phone);
  const texto = encodeURIComponent(message);
  return numero ? `https://wa.me/${numero}?text=${texto}` : `https://wa.me/?text=${texto}`;
}

export function mailtoUrl(email: string, subject: string, message: string) {
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
}

/* ---------- contatos salvos por cliente (ajuste manual do operador) ---------- */

type ContactMap = Record<string, Contato>;

function readMap(): ContactMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(CONTACT_KEY);
    return raw ? (JSON.parse(raw) as ContactMap) : {};
  } catch {
    return {};
  }
}

export function getSavedContact(clientId: string): Contato | null {
  return readMap()[clientId] ?? null;
}

export function saveContact(clientId: string, contato: Contato) {
  if (typeof window === "undefined") return;
  try {
    const map = readMap();
    map[clientId] = contato;
    window.localStorage.setItem(CONTACT_KEY, JSON.stringify(map));
  } catch {
    /* armazenamento indisponível */
  }
}
