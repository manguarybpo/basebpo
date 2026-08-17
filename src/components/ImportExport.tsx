import { useRef, useState } from "react";
import { Download, FileSpreadsheet, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { downloadCsv, parseCsv, toCsv, type CsvRow } from "@/lib/csv";

export type ImportResult = { imported: number; errors: string[] };

export function ImportExport({
  entity,
  headers,
  sample,
  exportRows,
  onImport,
}: {
  /** nome do arquivo/entidade, ex.: "categorias" */
  entity: string;
  headers: string[];
  /** linhas de exemplo do modelo de planilha */
  sample: Array<Record<string, string | number>>;
  /** dados atuais para exportação */
  exportRows: () => Array<Record<string, string | number>>;
  onImport: (rows: CsvRow[]) => ImportResult;
}) {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    try {
      const rows = parseCsv(await file.text());
      if (rows.length === 0) {
        toast.error("A planilha está vazia");
        return;
      }
      const missing = headers.filter((h) => !(h in rows[0]!));
      if (missing.length === headers.length) {
        toast.error("Cabeçalho não reconhecido. Baixe o modelo e preencha as colunas.");
        return;
      }
      const res = onImport(rows);
      setResult(res);
      if (res.imported > 0) toast.success(`${res.imported} registro(s) importado(s)`);
      else toast.error("Nenhum registro válido encontrado");
    } catch {
      toast.error("Não foi possível ler o arquivo");
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) setResult(null);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline">
          <FileSpreadsheet className="size-4" /> Importar / Exportar
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Planilhas de {entity}</DialogTitle>
          <DialogDescription>
            Baixe o modelo, preencha no Excel ou Google Sheets e importe. Arquivos .csv com separador
            ponto e vírgula ou vírgula.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3">
          <div className="rounded-lg border border-border bg-secondary/40 p-3 text-xs text-muted-foreground">
            <p className="mb-1 font-medium text-foreground">Colunas esperadas</p>
            <p className="break-words">{headers.join(" · ")}</p>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <Button
              variant="outline"
              onClick={() => downloadCsv(`modelo-${entity}`, toCsv(headers, sample))}
            >
              <Download className="size-4" /> Baixar modelo
            </Button>
            <Button variant="outline" onClick={() => downloadCsv(entity, toCsv(headers, exportRows()))}>
              <Download className="size-4" /> Exportar dados
            </Button>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
              e.target.value = "";
            }}
          />
          <Button onClick={() => inputRef.current?.click()}>
            <Upload className="size-4" /> Importar planilha (.csv)
          </Button>

          {result ? (
            <div className="rounded-lg border border-border p-3 text-xs">
              <p className="font-medium text-foreground">
                {result.imported} importado(s) · {result.errors.length} com erro
              </p>
              {result.errors.length > 0 ? (
                <ul className="mt-2 max-h-32 list-disc space-y-1 overflow-auto pl-4 text-muted-foreground">
                  {result.errors.slice(0, 20).map((err) => (
                    <li key={err}>{err}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
