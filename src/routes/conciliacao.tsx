import { useState, useMemo, useRef } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCheck,
  ClipboardPaste,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
  FileUp,
  History,
  Landmark,
  Paperclip,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Split,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useActiveClient } from "@/context/client-context";
import { bankLines as initialMockLines, entries, type BankLine } from "@/lib/mock-data";
import { brl, dateBR } from "@/lib/format";

export const Route = createFileRoute("/conciliacao")({
  head: () => ({
    meta: [
      { title: "Conciliação Bancária — BPO Flow" },
      {
        name: "description",
        content: "Conciliação bancária inteligente por banco e conta com validação de colunas.",
      },
    ],
  }),
  component: ConciliacaoPage,
});

type BankAccount = {
  id: string;
  bankName: string;
  code: string;
  agency: string;
  account: string;
  color: string;
};

type ImportBatch = {
  id: string;
  filename: string;
  bankAccount: string;
  importedAt: string;
  count: number;
  totalAmount: number;
};

type ValidationPreview = {
  validRows: BankLine[];
  errors: string[];
  totalAmount: number;
};

export function ConciliacaoPage() {
  const { client } = useActiveClient();

  const clientAccounts: BankAccount[] = useMemo(() => [
    { id: "inter-cc", bankName: "Banco Inter (C/C)", code: "0077", agency: "0001-9", account: "39323988-8", color: "text-amber-500" },
    { id: "inter-lci", bankName: "Inter (LCI IPCA Mensal)", code: "0077", agency: "0001-9", account: "39323988-8/LCI", color: "text-amber-600" },
    { id: "mp-carteira", bankName: "Mercado Pago (Carteira)", code: "0323", agency: "0001", account: "4921647998-1", color: "text-sky-500" },
    { id: "nu-conta", bankName: "Nubank (NuConta)", code: "0260", agency: "0001", account: "30379642-0", color: "text-purple-500" },
    { id: "nu-caixinha", bankName: "Nubank (Caixinhas RDB)", code: "0260", agency: "0001", account: "30379642-0/RDB", color: "text-purple-600" },
  ], []);

  const [activeAccountId, setActiveAccountId] = useState<string>("inter-cc");
  const [bankLines, setBankLines] = useState<BankLine[]>(
    initialMockLines.filter((b) => b.clientId === client.id)
  );

  const [search, setSearch] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [preview, setPreview] = useState<ValidationPreview | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [importHistory, setImportHistory] = useState<ImportBatch[]>([
    { id: "batch-1", filename: "Extrato_Banco_Inter_2026.ofx", bankAccount: "Banco Inter (C/C)", importedAt: "19/08/2026 10:15", count: 11, totalAmount: 144.60 },
    { id: "batch-2", filename: "Extrato_MercadoPago_2026.pdf", bankAccount: "Mercado Pago (Carteira)", importedAt: "19/08/2026 10:20", count: 139, totalAmount: 8679.51 },
    { id: "batch-3", filename: "Extrato_Nubank_2026.pdf", bankAccount: "Nubank (NuConta)", importedAt: "19/08/2026 10:25", count: 122, totalAmount: 1438.04 },
  ]);

  const [actionTabs, setActionTabs] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState<Record<string, {
    tipo: string;
    nome: string;
    descricao: string;
    categoria: string;
    centroCusto: string;
    notaContador: string;
    attachmentName?: string;
  }>>({});

  const activeAccount = clientAccounts.find((a) => a.id === activeAccountId) || clientAccounts[0]!;

  const filteredLines = useMemo(() => {
    return bankLines.filter((b) =>
      b.description.toLowerCase().includes(search.toLowerCase())
    );
  }, [bankLines, search]);

  const handleFormChange = (lineId: string, field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [lineId]: {
        tipo: prev[lineId]?.tipo || "Pagamento",
        nome: prev[lineId]?.nome || "",
        descricao: prev[lineId]?.descricao || "",
        categoria: prev[lineId]?.categoria || "Utilidades",
        centroCusto: prev[lineId]?.centroCusto || "Geral",
        notaContador: prev[lineId]?.notaContador || "",
        ...prev[lineId],
        [field]: value,
      },
    }));
  };

  const handleConfirmReconciliation = (line: BankLine) => {
    setBankLines((prev) => prev.filter((b) => b.id !== line.id));
    toast.success(`Transação de ${brl(Math.abs(line.amount))} conciliada com sucesso!`);
  };

  const handleIgnoreLine = (lineId: string) => {
    setBankLines((prev) => prev.filter((b) => b.id !== lineId));
    toast.info("Lançamento desconsiderado da conciliação.");
  };

  // VALIDAÇÃO PRÉVIA DE COLUNAS E PROCESSAMENTO
  const validateAndParseCsv = (text: string): ValidationPreview => {
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const errors: string[] = [];
    if (lines.length === 0) {
      return { validRows: [], errors: ["O arquivo está vazio."], totalAmount: 0 };
    }

    const firstLine = lines[0] || "";
    const delim = firstLine.includes(";") ? ";" : firstLine.includes("\t") ? "\t" : ",";
    const headers = firstLine.split(delim).map((h) => h.toLowerCase().trim());

    const dateIdx = headers.findIndex((h) => h.includes("data") || h.includes("date"));
    const descIdx = headers.findIndex((h) => h.includes("descri") || h.includes("memo") || h.includes("hist"));
    const valIdx = headers.findIndex((h) => h.includes("valor") || h.includes("amount"));

    if (dateIdx === -1) errors.push("Coluna de Data não identificada.");
    if (descIdx === -1) errors.push("Coluna de Descrição não identificada.");
    if (valIdx === -1) errors.push("Coluna de Valor (R$) não identificada.");

    const dataLines = (dateIdx !== -1 || descIdx !== -1 || valIdx !== -1) ? lines.slice(1) : lines;

    const validRows: BankLine[] = dataLines.map((line, idx) => {
      const parts = line.split(delim);
      const rawDate = parts[dateIdx !== -1 ? dateIdx : 0]?.trim() || "";
      const desc = parts[descIdx !== -1 ? descIdx : 1]?.trim() || "Lançamento";
      const rawVal = parts[valIdx !== -1 ? valIdx : parts.length - 1]?.trim() || "0";
      const cleanVal = rawVal.replace("R$", "").replace(/\s/g, "").replace(/\./g, "").replace(",", ".");
      const amount = Number(cleanVal) || 0;

      let formattedDate = rawDate;
      if (rawDate.includes("/")) {
        const [d, m, y] = rawDate.split("/");
        formattedDate = `${y}-${m}-${d}`;
      }

      // Pareamento automático com títulos existentes
      const matchEntry = entries.find((e) => Math.abs(e.amount - Math.abs(amount)) < 0.01);

      return {
        id: `csv-${Date.now()}-${idx}`,
        clientId: client.id,
        date: formattedDate || new Date().toISOString().slice(0, 10),
        description: desc.replace(/^"|"$/g, ""),
        amount,
        account: activeAccount.bankName,
        kind: matchEntry ? "match" : "manual",
        ...(matchEntry
          ? {
              suggestion: {
                entryId: matchEntry.id,
                label: matchEntry.description,
                confidence: 95,
              },
            }
          : {}),
      };
    }).filter((r) => r.amount !== 0);

    const totalAmount = validRows.reduce((acc, r) => acc + Math.abs(r.amount), 0);
    return { validRows, errors, totalAmount };
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isPdf = file.name.toLowerCase().endsWith(".pdf");
    const isOfx = file.name.toLowerCase().endsWith(".ofx");

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (!content) return;

      if (isOfx || content.includes("<OFX>")) {
        const parsed = parseOfxContent(content);
        setPreview({ validRows: parsed, errors: [], totalAmount: parsed.reduce((a, b) => a + Math.abs(b.amount), 0) });
      } else {
        const valRes = validateAndParseCsv(content);
        setPreview(valRes);
      }
    };
    reader.readAsText(file, "ISO-8859-1");
  };

  const parseOfxContent = (text: string): BankLine[] => {
    const chunks = text.split(/<ST
  };

  const parseOfxContent = (text: string): BankLine[] => {
    const chunks = text.split(/<STMTTRN>/i).slice(1);
    return chunks.map((chunk, idx) => {
      const getTag = (tag: string) => {
        const match = chunk.match(new RegExp(`<${tag}>([^<\\r\\n]*)`, "i"));
        return match && match ? match.trim() : "";
      };

      const dtPosted = getTag("DTPOSTED");
      const year = dtPosted.slice(0, 4);
      const month = dtPosted.slice(4, 6);
      const day = dtPosted.slice(6, 8);
      const formattedDate = year && month && day ? `${year}-${month}-${day}` : new Date().toISOString().slice(0, 10);
      const rawAmount = getTag("TRNAMT").replace(",", ".");
      const memo = getTag("MEMO") || getTag("NAME") || "Transação Bancária";
      const amount = Number(rawAmount) || 0;

      const matchEntry = entries.find((e) => Math.abs(e.amount - Math.abs(amount)) < 0.01);

      return {
        id: `ofx-${Date.now()}-${idx}`,
        clientId: client.id,
        date: formattedDate,
        description: memo.replace(/\s+/g, " "),
        amount,
        account: activeAccount.bankName,
        kind: matchEntry ? "match" : "manual",
        ...(matchEntry
          ? {
              suggestion: {
                entryId: matchEntry.id,
                label: matchEntry.description,
                confidence: 95,
              },
            }
          : {}),
      };
    });
  };

  const confirmImport = () => {
    if (!preview || preview.validRows.length === 0) return;
    setBankLines((prev) => [...preview.validRows, ...prev]);

    const newBatch: ImportBatch = {
      id: `batch-${Date.now()}`,
      filename: `Importação_${activeAccount.bankName}.csv`,
      bankAccount: activeAccount.bankName,
      importedAt: `${dateBR(new Date().toISOString().slice(0, 10))} ${new Date().toLocaleTimeString().slice(0, 5)}`,
      count: preview.validRows.length,
      totalAmount: preview.totalAmount,
    };
    setImportHistory((prev) => [newBatch, ...prev]);

    toast.success(`${preview.validRows.length} lançamentos validados e importados com sucesso!`);
    setPreview(null);
    setImportOpen(false);
    setPasteText("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const downloadTemplateCsv = () => {
    const csvContent =
      "Data;Descrição;Favorecido;Categoria;Valor;Tipo;Conta\n" +
      "10/08/2026;Honorários BPO Financeiro;Carvalho Silva Advocacia;Receita Operacional;1800,00;Receber;Banco Inter (C/C)\n" +
      "15/08/2026;Conta de Energia;Energisa Tocantins;Utilidades;-300,00;Pagar;Banco Inter (C/C)\n" +
      "21/08/2026;Internet Fibra;Pronto Fibra Ltda;Comunicação;-119,90;Pagar;Mercado Pago";

    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Modelo_Importacao_Conciliacao_BPO.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.success("Download da planilha modelo iniciado!");
  };

  return (
    <AppShell
      title="Conciliação Bancária & Importador Universal