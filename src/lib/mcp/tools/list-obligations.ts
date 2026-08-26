import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";
import { clientId, fail, guard, isoDate, limit, mapSupabaseError, ok, requireAuth } from "../result";

const TOOL = "list_obligations";

export default defineTool({
  name: TOOL,
  title: "Listar obrigações financeiras",
  description:
    "Lista obrigações financeiras (tributos, folha, fornecedores, taxas) com filtros opcionais. Retorna o envelope padrão { ok, tool, data: { obligations }, meta }.",
  inputSchema: {
    clientId: clientId.optional().describe("ID do cliente (ex.: fazenda-boa-vista)."),
    status: z
      .enum(["pendente", "aprovado", "pago", "atrasado"])
      .optional()
      .describe("Filtra pelo status da obrigação."),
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
        .from("obligations")
        .select("id, client_id, title, category, competence, due, amount, status, responsible")
        .order("due")
        .limit(max);

      if (input.clientId) query = query.eq("client_id", input.clientId);
      if (input.status) query = query.eq("status", input.status);
      if (input.dueFrom) query = query.gte("due", input.dueFrom);
      if (input.dueBefore) query = query.lte("due", input.dueBefore);

      const { data, error } = await query;
      if (error) {
        const mapped = mapSupabaseError(error);
        return fail(TOOL, mapped.code, mapped.message, mapped.details);
      }
      const obligations = data ?? [];
      return ok(
        TOOL,
        { obligations },
        {
          count: obligations.length,
          limit: max,
          filters: {
            clientId: input.clientId ?? null,
            status: input.status ?? null,
            dueFrom: input.dueFrom ?? null,
            dueBefore: input.dueBefore ?? null,
          },
        },
      );
    }),
});
