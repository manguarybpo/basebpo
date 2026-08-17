const GATEWAY = "https://ai.gateway.lovable.dev/v1/chat/completions";

type Block =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } }
  | { type: "file"; file: { filename: string; file_data: string } };

export async function askGatewayJson(system: string, blocks: Block[]) {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) throw new Error("Serviço de IA indisponível (chave ausente).");

  const res = await fetch(GATEWAY, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Lovable-API-Key": key },
    body: JSON.stringify({
      model: "google/gemini-3.6-flash",
      messages: [
        { role: "system", content: system },
        { role: "user", content: blocks },
      ],
      response_format: { type: "json_object" },
    }),
  });

  if (res.status === 429) throw new Error("Muitas análises seguidas. Aguarde alguns segundos e tente de novo.");
  if (res.status === 402) throw new Error("Créditos de IA esgotados. Adicione créditos no workspace para continuar.");
  if (!res.ok) throw new Error(`Falha na análise (${res.status}): ${(await res.text()).slice(0, 300)}`);

  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = json.choices?.[0]?.message?.content ?? "{}";
  try {
    return JSON.parse(content) as Record<string, unknown>;
  } catch {
    const match = content.match(/\{[\s\S]*\}/);
    return match ? (JSON.parse(match[0]) as Record<string, unknown>) : {};
  }
}

/** Parser local de arquivos OFX (não precisa de IA). */
export function parseOfx(text: string) {
  const get = (tag: string, chunk: string) => {
    const m = chunk.match(new RegExp(`<${tag}>([^<\\r\\n]*)`, "i"));
    return m?.[1]?.trim() ?? "";
  };
  const date = (raw: string) => {
    const d = raw.slice(0, 8);
    return d.length === 8 ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}` : "";
  };

  const bank = get("ORG", text) || get("BANKID", text) || "Banco";
  const account = get("ACCTID", text);
  const chunks = text.split(/<STMTTRN>/i).slice(1);
  const transacoes = chunks.map((c) => ({
    data: date(get("DTPOSTED", c)),
    descricao: (get("MEMO", c) || get("NAME", c) || "Lançamento").replace(/\s+/g, " "),
    documento: get("FITID", c),
    valor: Number(get("TRNAMT", c).replace(",", ".")) || 0,
  }));

  return {
    banco: bank,
    conta: account,
    saldo: Number(get("BALAMT", text).replace(",", ".")) || 0,
    transacoes,
  };
}
