import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";
import { clientId, competence, fail, guard, isoDate, mapSupabaseError, ok, requireAuth } from "../result";

const TOOL = "create_obligation";

export default defineTool({
  name: TOOL,
  title: "Criar obrigação financeira",
  description:
    "Cria uma nova obrigação financeira para um cliente do BPO. Retorna o envelope padrão { ok, tool, data: { obligation } }.",
  inputSchema: {
    clientId: clientId.describe("ID do cliente."),
    title: z.string().trim().min(3, "Informe uma descrição com ao menos 3 caracteres.").max(200),
    category: z
      .enum(["Tributo", "Folha", "Fornecedor", "Financiamento", "Taxa"])
      .describe("Categoria da obrigação."),
    competence: competence.describe("Competência no formato AAAA-MM."),
    due: isoDate.describe("Vencimento no formato AAAA-MM-DD."),
    amount: z.number().finite().positive("O valor deve ser maior que zero.").describe("Valor em reais."),
    responsible: z.string().trim().max(120).optional().describe("Responsável pela obrigação."),
    visibleToClient: z.boolean().optional().describe("Se o cliente vê a obrigação no portal."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  handler: async (input, ctx) =>
    guard(TOOL, async () => {
      const unauth = requireAuth(TOOL, ctx);
      if (unauth) return unauth;

      if (!input.due.startsWith(input.competence)) {
        return fail(TOOL, "invalid_input", "O vencimento deve pertencer à competência informada.", {
          competence: input.competence,
          due: input.due,
        });
      }

      const supabase = supabaseForUser(ctx);
      const { data, error } = await supabase
        .from("obligations")
        .insert({
          client_id: input.clientId,
          title: input.title,
          category: input.category,
          competence: input.competence,
          due: input.due,
          amount: input.amount,
          status: "pendente",
          responsible: input.responsible ?? ctx.getUserEmail() ?? "BPO",
          visible_to_client: input.visibleToClient ?? true,
          docs: [],
          created_by: ctx.getUserId(),
        })
        .select()
        .single();

      if (error) {
        const mapped = mapSupabaseError(error);
        return fail(TOOL, mapped.code, mapped.message, mapped.details);
      }
      return ok(TOOL, { obligation: data }, { created: true });
    }),
});
