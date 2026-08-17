import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const FileInput = z.object({
  name: z.string().min(1).max(200),
  mime: z.string().min(1).max(120),
  /** data URL (base64) do arquivo */
  dataUrl: z.string().min(10).max(20_000_000),
});

const TextInput = z.object({
  name: z.string().min(1).max(200),
  text: z.string().min(10).max(2_000_000),
});

const SYSTEM_DOC = `Você é um analista financeiro de um BPO brasileiro.
Leia o documento anexado e devolva SOMENTE um JSON com as chaves:
{"tipo":"boleto|nf|guia|contrato|recibo|outro","emissor":"","documento":"","valor":0,"vencimento":"AAAA-MM-DD","emissao":"AAAA-MM-DD","competencia":"MM/AAAA","linhaDigitavel":"","categoria":"Tributo|Folha|Fornecedor|Financiamento|Taxa","resumo":"","confianca":0.0}
Classifique como "guia" as contas de consumo (água, energia, telefone), taxas públicas, alvarás e tributos (DAS, DARF, FGTS, INSS, ISS).
Alvarás e taxas municipais usam categoria "Taxa"; tributos federais/estaduais usam "Tributo"; contas de consumo usam "Fornecedor".
Recibos de serviço usam tipo "recibo" e, sem vencimento explícito, repita a data de emissão em "vencimento".
Valores em número (ponto decimal). Campos desconhecidos vão como "" ou 0.`;

const SYSTEM_EXTRATO = `Você lê extratos bancários brasileiros. Devolva SOMENTE um JSON:
{"banco":"","conta":"","periodo":"","saldo":0,"transacoes":[{"data":"AAAA-MM-DD","descricao":"","documento":"","valor":0}]}
Saídas com valor negativo e entradas positivas. Máximo de 200 transações.`;

const DocOut = z.object({
  tipo: z.string().default("outro"),
  emissor: z.string().default(""),
  documento: z.string().default(""),
  valor: z.coerce.number().default(0),
  vencimento: z.string().default(""),
  emissao: z.string().default(""),
  competencia: z.string().default(""),
  linhaDigitavel: z.string().default(""),
  categoria: z.string().default("Fornecedor"),
  resumo: z.string().default(""),
  confianca: z.coerce.number().default(0),
});
export type DocumentoIA = z.infer<typeof DocOut>;

const ExtratoOut = z.object({
  banco: z.string().default(""),
  conta: z.string().default(""),
  periodo: z.string().default(""),
  saldo: z.coerce.number().default(0),
  transacoes: z
    .array(
      z.object({
        data: z.string().default(""),
        descricao: z.string().default(""),
        documento: z.string().default(""),
        valor: z.coerce.number().default(0),
      }),
    )
    .default([]),
});
export type ExtratoIA = z.infer<typeof ExtratoOut>;

function block(input: z.infer<typeof FileInput>) {
  return input.mime.startsWith("image/")
    ? { type: "image_url" as const, image_url: { url: input.dataUrl } }
    : { type: "file" as const, file: { filename: input.name, file_data: input.dataUrl } };
}

export const analisarDocumento = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => FileInput.parse(input))
  .handler(async ({ data }) => {
    const { askGatewayJson } = await import("./documentos.server");
    const out = await askGatewayJson(SYSTEM_DOC, [
      { type: "text", text: `Arquivo: ${data.name}. Extraia os dados para pagamento.` },
      block(data),
    ]);
    return DocOut.parse(out);
  });

export const lerExtratoPdf = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => FileInput.parse(input))
  .handler(async ({ data }) => {
    const { askGatewayJson } = await import("./documentos.server");
    const out = await askGatewayJson(SYSTEM_EXTRATO, [
      { type: "text", text: `Extrato: ${data.name}. Liste todas as transações.` },
      block(data),
    ]);
    return ExtratoOut.parse(out);
  });

export const lerExtratoOfx = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => TextInput.parse(input))
  .handler(async ({ data }) => {
    const { parseOfx } = await import("./documentos.server");
    return ExtratoOut.parse(parseOfx(data.text));
  });
