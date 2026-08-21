import { useState, useMemo, useEffect, useRef } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  FileCheck2,
  FileCode2,
  FilePlus,
  FileSpreadsheet,
  FileText,
  FileUp,
  FolderSync,
  Landmark,
  Layers,
  Paperclip,
  Pencil,
  Plus,
  Receipt,
  Search,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { useActiveClient } from "@/context/client-context";
import { brl, dateBR } from "@/lib/format";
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
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/documentos")({
  head: () => ({
    meta: [
      { title: "Leitor IA & Documentos Importados — BPO Flow" },
      {
        name: "description",
        content: "Extração inteligente de faturas, XMLs e vinculação direta com lançamentos.",
      },
    ],
  }),
  component: DocumentosPage,
});

export type AnalyzedDoc = {
  id: string;
  clientId: string;
  filename: string;
  emissor: string;
  type: "nfse" | "nfe" | "boleto" | "guia" | "recibo" | "extrato";
  amount: number;
  due: string;
  competence: string;
  suggestedCategory: string;
  confidence: number;
  summary: string;
  digitableLine?: string;
};

export function DocumentosPage() {
  const { client } = useActiveClient();

  const docsKey = `agrobpo:analyzed_docs_v2:${client.id}`;
  const entriesKey = `agrobpo:entries:${client.id}`;
  const obKey = `agrobpo:obligations_v3:${client.id}`;
  const propsKey = `agrobpo:properties:${client.id}`;

  const [docs, setDocs] = useState<AnalyzedDoc[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(docsKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [properties, setProperties] = useState<any[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(docsKey);
      setDocs(saved ? JSON.parse(saved) : []);
      const p = localStorage.getItem(propsKey);
      setProperties(p ? JSON.parse(p) : []);
    } catch {}
  }, [client.id, docsKey, propsKey]);

  const saveDocs = (newDocs: AnalyzedDoc[]) => {
    setDocs(newDocs);
    try {
      localStorage.setItem(docsKey, JSON.stringify(newDocs));
    } catch {}
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("todos");

  // Modal de Destino e Encaminhamento
  const [selectedDoc, setSelectedDoc] = useState<AnalyzedDoc | null>(null);
  const [targetModule, setTargetModule] = useState<"lancamentos" | "obrigacao" | "imovel">("lancamentos");
  const [selectedPropId, setSelectedPropId] = useState<string>("");
  const [customDescription, setCustomDescription] = useState("");
  const [customCategory, setCustomCategory] = useState("");

  // SIMULA EXTRAÇÃO POR IA AO ENVIAR ARQUIVO
  const handleFilesUpload = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsProcessing(true);

    setTimeout(() => {
      const newExtracted: AnalyzedDoc[] = [];

      Array.from(files).forEach((file, idx) => {
        const isPdf = file.name.toLowerCase().endsWith(".pdf");
        const isXml = file.name.toLowerCase().endsWith(".xml");
        const nameClean = file.name.replace(/\.[^/.]+$/, "");

        newExtracted.push({
          id: `doc-${Date.now()}-${idx}`,
          clientId: client.id,
          filename: file.name,
          emissor: nameClean.includes("BRK")
            ? "BRK AMBIENTAL TOCANTINS S.A."
            : nameClean.includes("Energisa")
              ? "Energisa Tocantins Distribuidora"
              : nameClean.includes("Aluguel")
                ? "Aluguel Apartamento"
                : `Emissor — ${nameClean}`,
          type: isXml ? "nfe" : nameClean.toLowerCase().includes("guia") ? "guia" : "boleto",
          amount: nameClean.includes("BRK") ? 263.97 : nameClean.includes("Energisa") ? 378.37 : 1250.0,
          due: "2026-08-25",
          competence: "08/2026",
          suggestedCategory: nameClean.includes("BRK")
            ? "Água & Esgoto"
            : nameClean.includes("Energisa")
              ? "Energia Elétrica"
              : "Honorários & Fornecedores",
          confidence: 98,
          summary: `Documento ${file.name} extraído automaticamente com dados de vencimento e valor.`,
          digitableLine: "34191.79001 01043.510047 91020.150008 5 98210000026397",
        });
      });

      const updated = [...newExtracted, ...docs];
      saveDocs(updated);
      setIsProcessing(false);
      toast.success(`${files.length} documento(s) processado(s) pelo Leitor IA!`);
    }, 1000);
  };

  const openForwardModal = (d: AnalyzedDoc) => {
    setSelectedDoc(d);
    setTargetModule("lancamentos");
    setCustomDescription(d.emissor);
    setCustomCategory(d.suggestedCategory);
    setSelectedPropId(properties[0]?.id || "");
  };

  // VINCULAR E ENCAMINHAR O DOCUMENTO DEFINITIVAMENTE
  const handleConfirmForward = () => {
    if (!selectedDoc) return;

    if (targetModule === "lancamentos") {
      // 1. GRAVA DIRETAMENTE EM LANÇAMENTOS FINANCEIROS
      try {
        const saved = localStorage.getItem(entriesKey);
        const currentEntries = saved ? JSON.parse(saved) : [];

        const newEntry = {
          id: `ent-doc-${Date.now()}`,
          clientId: client.id,
          type: "pagar",
          description: customDescription.trim() || selectedDoc.emissor,
          counterparty: selectedDoc.emissor,
          category: customCategory || selectedDoc.suggestedCategory,
          costCenter: "Geral",
          due: selectedDoc.due,
          amount: selectedDoc.amount,
          status: "pendente",
          isReconciled: false,
          attachment: selectedDoc.filename,
        };

        localStorage.setItem(entriesKey, JSON.stringify([newEntry, ...currentEntries]));
        toast.success(`Documento "${selectedDoc.filename}" vinculado aos Lançamentos com sucesso!`);
      } catch {}
    } else if (targetModule === "obrigacao") {
      // 2. GRAVA NA ABA DE OBRIGAÇÕES
      try {
        const saved = localStorage.getItem(obKey);
        const currentObs = saved ? JSON.parse(saved) : [];

        const newOb = {
          id: `ob-doc-${Date.now()}`,
          clientId: client.id,
          title: customDescription.trim() || selectedDoc.emissor,
          category: customCategory || selectedDoc.suggestedCategory,
          competence: "08/2026",
          due: selectedDoc.due,
          amount: selectedDoc.amount,
          status: "pendente",
          responsible: client.name,
          visibleToClient: true,
          docName: selectedDoc.filename,
          code: selectedDoc.digitableLine,
        };

        localStorage.setItem(obKey, JSON.stringify([newOb, ...currentObs]));
        toast.success(`Documento "${selectedDoc.filename}" encaminhado para Obrigações!`);
      } catch {}
    } else if (targetModule === "imovel") {
      // 3. VINCULA A UM IMÓVEL CADASTRADO
      const prop = properties.find((p) => p.id === selectedPropId) || properties[0];
      if (!prop) {
        toast.error("Nenhum imóvel cadastrado. Cadastre um imóvel primeiro.");
        return;
      }

      const newExp = {
        id: `exp-${Date.now()}`,
        description: customDescription.trim() || selectedDoc.emissor,
        category: customCategory || selectedDoc.suggestedCategory,
        amount: selectedDoc.amount,
        frequency: "mensal",
        dueDay: Number(selectedDoc.due.slice(8, 10)) || 15,
      };

      const updatedProps = properties.map((p) =>
        p.id === prop.id ? { ...p, expenses: [...(p.expenses || []), newExp] } : p,
      );
      setProperties(updatedProps);
      try {
        localStorage.setItem(propsKey, JSON.stringify(updatedProps));
      } catch {}

      toast.success(`Documento vinculado ao imóvel "${prop.name}"!`);
    }

    // REMOVE O DOCUMENTO PROCESSADO DO LEITOR IA PARA NÃO FICAR PENDENTE
    const remaining = docs.filter((d) => d.id !== selectedDoc.id);
    saveDocs(remaining);
    setSelectedDoc(null);
  };

  const handleDeleteDoc = (id: string) => {
    const updated = docs.filter((d) => d.id !== id);
    saveDocs(updated);
    toast.success("Documento removido da lista!");
  };

  const filteredDocs = useMemo(() => {
    return docs.filter((d) => {
      const match =
        d.filename.toLowerCase().includes(search.toLowerCase()) ||
        d.emissor.toLowerCase().includes(search.toLowerCase());
      if (!match) return false;
      if (tab === "boletos") return d.type === "boleto";
      if (tab === "nfe") return d.type === "nfe" || d.type === "nfse";
      if (tab === "guias") return d.type === "guia";
      return true;
    });
  }, [docs, search, tab]);

  return (
    <AppShell
      title="Leitor IA & Documentos Importados"
      subtitle={`Extração automática de XMLs, PDFs e vinculação a lançamentos · Cliente: ${client.name}`}
      actions={
        <div className="flex items-center gap-2">
          <Link to="/lancamentos">
            <Button size="sm" variant="outline">
              <Receipt className="size-4 mr-1" /> Ver Lançamentos
            </Button>
          </Link>
          <Button
            size="sm"
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
            onClick={() => fileInputRef.current?.click()}
          >
            <Plus className="size-4 mr-1" /> Importar Novos Documentos
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.xml,.png,.jpg,.jpeg"
            className="hidden"
            onChange={(e) => handleFilesUpload(e.target.files)}
          />
        </div>
      }
    >
      <div className="space-y-6">
        {/* DROPZONE DE IMPORTAÇÃO */}
        <div
          onClick={() => fileInputRef.current?.click()}
          className="panel p-8 border-2 border-dashed border-primary/40 bg-primary/5 hover:bg-primary/10 transition-all text-center cursor-pointer rounded-2xl space-y-2"
        >
          <UploadCloud className="mx-auto size-10 text-primary animate-bounce" />
          <h3 className="font-bold text-sm text-foreground">
            Arraste ou clique para importar PDFs, XMLs de Notas Fiscais ou Faturas
          </h3>
          <p className="text-xs text-muted-foreground">
            O Leitor de IA extrai automaticamente o valor, vencimento, fornecedor e linha digitável.
          </p>
        </div>

        {/* LISTA DE DOCUMENTOS EXTRAÍDOS AGUARDANDO VÍNCULO */}
        <div className="panel p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <Tabs value={tab} onValueChange={setTab}>
                <TabsList>
                  <TabsTrigger value="todos">Todos ({docs.length})</TabsTrigger>
                  <TabsTrigger value="boletos">Boletos ({docs.filter((d) => d.type === "boleto").length})</TabsTrigger>
                  <TabsTrigger value="nfe">
                    Notas Fiscais ({docs.filter((d) => d.type === "nfe" || d.type === "nfse").length})
                  </TabsTrigger>
                  <TabsTrigger value="guias">Guias ({docs.filter((d) => d.type === "guia").length})</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <div className="relative min-w-[14rem]">
              <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar documento..."
                className="h-9 pl-8 text-xs"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {filteredDocs.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground space-y-2">
              <FileCheck2 className="mx-auto size-8 text-muted-foreground/40" />
              <p className="font-semibold text-foreground">Nenhum documento pendente no Leitor IA.</p>
              <p className="text-xs">Todos os arquivos importados já foram vinculados a lançamentos ou obrigações.</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="rounded-xl border border-border bg-card p-4 space-y-3 shadow-sm hover:border-primary/40 transition-all flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                          <Paperclip className="size-3.5 text-primary shrink-0" />
                          <span className="truncate">{doc.filename}</span>
                        </span>
                        <p className="text-xs text-muted-foreground mt-0.5">{doc.emissor}</p>
                      </div>
                      <Badge
                        variant="outline"
                        className="text-[10px] uppercase font-bold text-primary border-primary/30"
                      >
                        {doc.type}
                      </Badge>
                    </div>

                    <div className="flex items-baseline justify-between pt-1">
                      <div>
                        <span className="text-xs text-muted-foreground">Valor Extraído:</span>
                        <p className="num text-lg font-bold text-foreground">{brl(doc.amount)}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs text-muted-foreground">Vencimento:</span>
                        <p className="text-xs font-bold text-foreground">{dateBR(doc.due)}</p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 px-2 text-destructive hover:bg-destructive/10"
                      onClick={() => handleDeleteDoc(doc.id)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>

                    <Button
                      size="sm"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-8 text-xs gap-1.5"
                      onClick={() => openForwardModal(doc)}
                    >
                      <ArrowRight className="size-3.5" /> Vincular a Lançamentos
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* MODAL DE VINCULAÇÃO DE DESTINO */}
      <Dialog open={!!selectedDoc} onOpenChange={(open) => !open && setSelectedDoc(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FolderSync className="size-5 text-primary" /> Vincular Documento a Lançamento
            </DialogTitle>
            <DialogDescription>
              Para onde deseja encaminhar{" "}
              <strong>
                {selectedDoc?.filename} ({selectedDoc ? brl(selectedDoc.amount) : ""})
              </strong>
              ?
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-xs">
            <div className="space-y-1.5">
              <Label className="font-bold text-foreground">Escolha o Destino *</Label>
              <div className="grid grid-cols-3 gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={targetModule === "lancamentos" ? "default" : "outline"}
                  onClick={() => setTargetModule("lancamentos")}
                  className={`h-9 text-xs ${targetModule === "lancamentos" ? "bg-emerald-600 text-white font-bold" : ""}`}
                >
                  💵 Lançamentos
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={targetModule === "obrigacao" ? "default" : "outline"}
                  onClick={() => setTargetModule("obrigacao")}
                  className={`h-9 text-xs ${targetModule === "obrigacao" ? "bg-emerald-600 text-white font-bold" : ""}`}
                >
                  📑 Obrigações
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={targetModule === "imovel" ? "default" : "outline"}
                  onClick={() => setTargetModule("imovel")}
                  className={`h-9 text-xs ${targetModule === "imovel" ? "bg-emerald-600 text-white font-bold" : ""}`}
                >
                  🏢 Imóvel
                </Button>
              </div>
            </div>

            {targetModule === "imovel" && (
              <div className="space-y-1">
                <Label>Selecione o Imóvel</Label>
                <Select value={selectedPropId} onValueChange={setSelectedPropId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o imóvel..." />
                  </SelectTrigger>
                  <SelectContent>
                    {properties.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1">
              <Label>Descrição</Label>
              <Input value={customDescription} onChange={(e) => setCustomDescription(e.target.value)} />
            </div>

            <div className="space-y-1">
              <Label>Categoria</Label>
              <Input value={customCategory} onChange={(e) => setCustomCategory(e.target.value)} />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedDoc(null)}>
              Cancelar
            </Button>
            <Button onClick={handleConfirmForward} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
              Confirmar e Criar Lançamento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
