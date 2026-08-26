import { z } from "zod";

/** Códigos de erro padronizados devolvidos por todas as ferramentas MCP. */
export const ERROR_CODES = [
  "unauthenticated",
  "forbidden",
  "invalid_input",
  "not_found",
  "conflict",
  "upstream_error",
  "internal_error",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

type ToolResult = {
  content: { type: "text"; text: string }[];
  structuredContent: Record<string, unknown>;
  isError?: boolean;
};

/** Envelope de sucesso: { ok: true, tool, data, meta }. */
export function ok(
  tool: string,
  data: Record<string, unknown>,
  meta: Record<string, unknown> = {},
): ToolResult {
  const payload = { ok: true as const, tool, data, meta };
  return {
    content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
    structuredContent: payload,
  };
}

/** Envelope de erro: { ok: false, tool, error: { code, message, details? } }. */
export function fail(
  tool: string,
  code: ErrorCode,
  message: string,
  details?: Record<string, unknown>,
): ToolResult {
  const payload = {
    ok: false as const,
    tool,
    error: details ? { code, message, details } : { code, message },
  };
  return {
    content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
    structuredContent: payload,
    isError: true,
  };
}

/** Traduz um erro do PostgREST/Supabase para um código padronizado. */
export function mapSupabaseError(error: {
  code?: string | null;
  message: string;
  details?: string | null;
  hint?: string | null;
}): { code: ErrorCode; message: string; details: Record<string, unknown> } {
  const pg = error.code ?? "";
  let code: ErrorCode = "upstream_error";
  if (pg === "42501" || pg === "PGRST301" || /row-level security/i.test(error.message)) {
    code = "forbidden";
  } else if (pg === "PGRST116") {
    code = "not_found";
  } else if (pg === "23505") {
    code = "conflict";
  } else if (pg === "23503" || pg === "23502" || pg === "22P02" || pg === "22007") {
    code = "invalid_input";
  }
  return {
    code,
    message: error.message,
    details: { pgCode: error.code ?? null, hint: error.hint ?? null, detail: error.details ?? null },
  };
}

/** Garante que a chamada tem um usuário autenticado; devolve o resultado de erro se não tiver. */
export function requireAuth(tool: string, ctx: { isAuthenticated: () => boolean }) {
  if (!ctx.isAuthenticated()) {
    return fail(tool, "unauthenticated", "Conexão sem usuário autenticado. Refaça a autorização OAuth.");
  }
  return null;
}

/** Executa o handler capturando exceções inesperadas num envelope de erro. */
export async function guard(tool: string, run: () => Promise<ToolResult>): Promise<ToolResult> {
  try {
    return await run();
  } catch (err) {
    return fail(tool, "internal_error", err instanceof Error ? err.message : String(err));
  }
}

/** Validadores reutilizáveis. */
export const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use o formato AAAA-MM-DD.");

export const competence = z
  .string()
  .regex(/^\d{4}-\d{2}$/, "Use o formato AAAA-MM.");

export const clientId = z
  .string()
  .trim()
  .min(1, "clientId é obrigatório.")
  .max(120);

export const limit = z
  .number()
  .int()
  .min(1)
  .max(200)
  .optional()
  .describe("Máximo de registros a retornar (1-200, padrão 100).");
