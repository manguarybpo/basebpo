/** Utilitários de importação/exportação em CSV (compatível com Excel/Google Sheets). */

export type CsvRow = Record<string, string>;

/** Detecta o separador mais provável (; padrão brasileiro, ou ,). */
function detectDelimiter(line: string): string {
  const semi = (line.match(/;/g) ?? []).length;
  const comma = (line.match(/,/g) ?? []).length;
  return semi >= comma ? ";" : ",";
}

/** Faz o parse de um CSV com aspas, quebras de linha e cabeçalho na 1ª linha. */
export function parseCsv(text: string): CsvRow[] {
  const clean = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const firstLine = clean.split("\n")[0] ?? "";
  const delim = detectDelimiter(firstLine);

  const rows: string[][] = [];
  let field = "";
  let row: string[] = [];
  let quoted = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i]!;
    if (quoted) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i += 1;
        } else quoted = false;
      } else field += ch;
      continue;
    }
    if (ch === '"') quoted = true;
    else if (ch === delim) {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  row.push(field);
  rows.push(row);

  const header = (rows.shift() ?? []).map((h) => h.trim());
  return rows
    .filter((r) => r.some((c) => c.trim() !== ""))
    .map((r) => {
      const obj: CsvRow = {};
      header.forEach((h, idx) => {
        obj[h] = (r[idx] ?? "").trim();
      });
      return obj;
    });
}

/** Serializa linhas em CSV com separador ";" (abre direto no Excel em pt-BR). */
export function toCsv(headers: string[], rows: Array<Record<string, string | number>>): string {
  const esc = (v: string | number | undefined) => {
    const s = String(v ?? "");
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [headers.join(";")];
  for (const r of rows) lines.push(headers.map((h) => esc(r[h])).join(";"));
  return lines.join("\n");
}

/** Dispara o download do arquivo no navegador. */
export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Converte texto de valor brasileiro (1.234,56) ou americano em número. */
export function parseNumber(input: string): number {
  const raw = (input ?? "").replace(/[R$\s]/g, "");
  if (!raw) return 0;
  const normalized = raw.includes(",") ? raw.replace(/\./g, "").replace(",", ".") : raw;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : 0;
}

/** Aceita variações de "sim/não", "true/false", "1/0". */
export function parseBool(input: string, fallback = true): boolean {
  const v = (input ?? "").trim().toLowerCase();
  if (!v) return fallback;
  return ["sim", "s", "true", "1", "ativo", "ativa", "yes"].includes(v);
}
