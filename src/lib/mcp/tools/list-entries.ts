import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";
import { clientId, fail, guard, isoDate, limit, mapSupabaseError, ok, requireAuth } from "../result";

const TOOL = "list_financial_entries";

export default defineTool({
  name: TOOL,
  title: "Listar lançamentos financeiros",
  description:
    "Lista lançamentos financeiros (contas a pagar e a receber) de um cliente. Retorna o envelope padrão { ok, tool, data: { entries }, meta }.",
  inputSchema: {
    clientId: clientId.describe("ID do cliente (obrigatório)."),
    type: z.enum(["pagar", "receber"]).optional().describe("Tipo do lançamento."),
    status: z
      .enum(["pendente", "pago", "atrasado", "cancelado"])
      .optional()
      .describe("Status do lançamento."),
    onlyUnreconciled: z.boolean().optional().describe("Se verdadeiro, retorna só os não conciliados."),
    dueFrom: isoDate.optional().describe("Vencimento mínimo (AAAA-MM-DD)."),
    dueBefore: isoDate.optional().describe("Vencimento máximo (AAAA-MM-DD)."),
    limit,
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (input, ctx) =>
    guard(TOOL, async () => {
      const unauth = requireAuth(TOOL, ctx);
      if (unauth) return unauth;

      if (input.dueFrom && input.dueBefore && input.dueFrom > input.dueBefore) {
        return fail(TOOL, "invalid_input", "dueFrom precisa ser anterior ou igual a dueBefore.", {
          dueFrom: input.dueFrom,
          dueBefore: input.dueBefore,
        });
      }

      const max = input.limit ?? 100;
      const supabase = supabaseForUser(ctx);
      let query = supabase
        .from("financial_entries")
        .select(
          "id, client_id, type, description, counterparty, category, cost_center, due, amount, status, is_reconciled",
        )
        .eq("client_id", input.clientId)
        .order("due")
        .limit(max);

      if (input.type) query = query.eq("type", input.type);
      if (input.status) query = query.eq("status", input.status);
      if (input.onlyUnreconciled) query = query.eq("is_reconciled", false);
      if (input.dueFrom) query = query.gte("due", input.dueFrom);
      if (input.dueBefore) query = query.lte("due", input.dueBefore);

      const { data, error } = await query;
      if (error) {
        const mapped = mapSupabaseError(error);
        return fail(TOOL, mapped.code, mapped.message, mapped.details);
      }
      const entries = data ?? [];
      return ok(
        TOOL,
        { entries },
        {
          count: entries.length,
          limit: max,
          filters: {
            clientId: input.clientId,
            type: input.type ?? null,
            status: input.status ?? null,
            onlyUnreconciled: input.onlyUnreconciled ?? false,
          },
        },
      );
    }),
});
