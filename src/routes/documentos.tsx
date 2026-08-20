import { useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  DollarSign,
  FileCode2,
  FileSpreadsheet,
  FileText,
  FileUp,
  Landmark,
  Paperclip,
  Plus,
  Receipt,
  Send,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { useActiveClient } from "@/context/client-context";
import { brl, dateBR } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/documentos")({
  head: () => ({
    meta: [
      { title: "Leitor IA de Documentos — BPO Flow" },
      {
        name: "description",
        content: "Extração inteligente de faturas, boletos e notas com encaminhamento para abas.",
      },
    ],
  }),
  component: DocumentosPage,
});

type AnalyzedDoc = {
  id: string;
  filename: string;
  emissor: string;
  type: "guia" | "boleto" | "nf" | "extrato";
  amount: number;
  due: string;
  confidence: number;
  suggestedCategory: string;
};

export function DocumentosPage() {
  const { client } = useActiveClient();

  const obKey = `agrobpo:obligations:${client.id}`;
  const propsKey = `agrobpo:properties:${client.id}`;
  const linesKey = `agrobpo:banklines:${client.id}`;
  const entriesKey = `agrobpo:entries:${client.id}`;

  const [properties, setProperties] = useState<any[]>([]);

  useEffect(() => {
    try {
      const p = localStorage.getItem(propsKey);
      setProperties(p ? JSON.parse(p) : []);
    } catch {}
  }, [client.id, propsKey]);

  const [docs, setDocs] = useState<AnalyzedDoc[]>([
    {
      id: "doc-1",
      filename: "fatura BRK 8-2026.pdf",
      emissor: "BRK Ambiental",
      type: "guia",
      amount: 263.97,
      due: "2026-08-21",
      confidence: 99,
      suggestedCategory: "Água & Esgoto",
    },
    {
      id: "doc-2",
      filename: "fatura_energisa_08_2026.pdf",
      emissor: "Energisa Tocantins",
      type: "guia",
      amount: 378.37,
      due: "2026-08-26",
      confidence: 98,
      suggestedCategory: "Energia Elétrica",
    },
    {
      id: "doc-3",
      filename: "boleto_pronto_fibra.pdf",
      emissor: "Pronto Fibra Ltda",
      type: "boleto",
      amount: 119.9,
      due: "2026-08-25",
      confidence: 97,
      suggestedCategory: "Internet & Telefonia",
    },
  ]);

  const [isDragging, setIsDragging] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<AnalyzedDoc | null>(null);

  // Destino do encaminhamento
  const [targetModule, setTargetModule] = useState<"imovel" | "obrigacao" | "conciliacao" | "lancamento">("imovel");
  const [selectedPropId, setSelectedPropId] = useState<string>("");

  const handleOpenForwardModal = (d: AnalyzedDoc) => {
    setSelectedDoc(d);
    setSelectedPropId(properties[0]?.id || "");
  };

  // ENCAMINHA O DOCUMENTO PARA A ABA ESCOLHIDA
  const handleConfirmForward = () => {
    if (!selectedDoc) return;

    if (targetModule === "imovel") {
      const prop = properties.find((p) => p.id === selectedPropId) || properties[0];
      if (!prop) {
        toast.error("Nenhum imóvel cadastrado. Cadastre um imóvel primeiro em Patrimônio & Imóveis.");
        return;
      }

      const newExp = {
        id: `exp-${Date.now()}`,
        description: selectedDoc.emissor,
        category: selectedDoc.suggestedCategory,
        amount: selectedDoc.amount,
        frequency: "mensal",
        dueDay: Number(selectedDoc.due.slice(8, 10)) || 10,
      };

      const updatedProps = properties.map((p) =>
        p.id === prop.id ? { ...p, expenses: [...(p.expenses || []), newExp] } : p,
      );
      setProperties(updatedProps);
      try {
        localStorage.setItem(propsKey, JSON.stringify(updatedProps));
        // Sincroniza na agenda
        const agendaKey = `agrobpo:property_agenda:${client.id}`;
        const currentAgenda = JSON.parse(localStorage.getItem(agendaKey) || "[]");
        localStorage.setItem(
          agendaKey,
          JSON.stringify([...currentAgenda, { ...newExp, propertyName: prop.name, date: selectedDoc.due }]),
        );
      } catch {}

      toast.success(`Fatura vinculada com sucesso ao imóvel "${prop.name}"!`);
    } else if (targetModule === "obrigacao") {
      const saved = localStorage.getItem(obKey);
      const currentObs = saved ? JSON.parse(saved) : [];

      const newOb = {
        id: `ob-${Date.now()}`,
        clientId: client.id,
        title: `${selectedDoc.type.toUpperCase()} — ${selectedDoc.emissor}`,
        category: "Fornecedor",
        competence: "08/2026",
        due: selectedDoc.due,
        amount: selectedDoc.amount,
        status: "pendente",
        responsible: client.name,
        visibleToClient: true,
        docName: selectedDoc.filename,
        docKind: selectedDoc.type,
      };

      localStorage.setItem(obKey, JSON.stringify([newOb, ...currentObs]));
      toast.success(`Encaminhado para a aba de Obrigações Financeiras!`);
    } else if (targetModule === "conciliacao") {
      const saved = localStorage.getItem(linesKey);
      const currentLines = saved ? JSON.parse(saved) : [];

      const newLine = {
        id: `ia-${Date.now()}`,
        clientId: client.id,
        date: selectedDoc.due,
        description: `IA Extrato: ${selectedDoc.emissor}`,
        amount: -selectedDoc.amount,
        account: "Conta Bancária",
        kind: "manual",
      };

      localStorage.setItem(linesKey, JSON.stringify([newLine, ...currentLines]));
      toast.success(`Documento enviado para a fila de Conciliação Bancária!`);
    } else {
      const saved = localStorage.getItem(entriesKey);
      const currentEntries = saved ? JSON.parse(saved) : [];

      const newEntry = {
        id: `ent-${Date.now()}`,
        clientId: client.id,
        type: "pagar",
        description: selectedDoc.emissor,
        counterparty: selectedDoc.emissor,
        category: selectedDoc.suggestedCategory,
        costCenter: "Geral",
        due: selectedDoc.due,
        amount: selectedDoc.amount,
        status: "aberto",
        isReconciled: false,
        attachment: selectedDoc.filename,
      };

      localStorage.setItem(entriesKey, JSON.stringify([newEntry, ...currentEntries]));
      toast.success(`Lançamento financeiro criado com sucesso!`);
    }

    setDocs((prev) => prev.filter((d) => d.id !== selectedDoc.id));
    setSelectedDoc(null);
  };

  return (
    <AppShell
      title="Leitor IA de Documentos"
      subtitle={`Extração de PDFs e encaminhamento inteligente para as abas · Cliente: ${client.name}`}
    >
      <div className="space-y-6">
        {/* DROPZONE DE ARQUIVOS */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const f = e.dataTransfer.files[0];
            if (f) {
              const newDoc: AnalyzedDoc = {
                id: `doc-${Date.now()}`,
                filename: f.name,
                emissor: f.name.replace(/\.pdf$/i, "").replace(/[-_]/g, " "),
                type: "guia",
                amount: 199.9,
                due: "2026-08-28",
                confidence: 96,
                suggestedCategory: "Utilidades",
              };
              setDocs((prev) => [newDoc, ...prev]);
              toast.success(`Documento "${f.name}" analisado pela IA!`);
            }
          }}
          className={`panel p-8 text-center border-2 border-dashed transition-all cursor-pointer ${
            isDragging ? "border-primary bg-primary/10" : "border-border hover:bg-secondary/30"
          }`}
        >
          <Sparkles className="mx-auto size-10 text-primary mb-2 animate-pulse" />
          <p className="font-bold text-sm text-foreground">Arraste faturas, contas ou comprovantes em PDF aqui</p>
          <p className="text-xs text-muted-foreground mt-1">A IA extrai automaticamente emissor, vencimento e valor.</p>
        </div>

        {/* LISTA DE DOCUMENTOS EXTRAÍDOS COM O BOTÃO DE ENCAMINHAR */}
        <div className="panel p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h3 className="text-sm font-bold text-foreground">Faturas e Boletos Analisados pela IA</h3>
            <Badge variant="outline" className="text-xs">
              {docs.length} prontos para envio
            </Badge>
          </div>

          <div className="divide-y divide-border text-sm">
            {docs.map((d) => (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-foreground">{d.emissor}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {d.filename} · vence <strong>{dateBR(d.due)}</strong> · Confiança IA {d.confidence}%
                  </p>
                  <Badge variant="secondary" className="text-[10px] mt-1">
                    {d.suggestedCategory}
                  </Badge>
                </div>
                <div className="flex items-center gap-4">
                  <span className="num font-bold text-base text-foreground">{brl(d.amount)}</span>
                  <Button
                    size="sm"
                    onClick={() => handleOpenForwardModal(d)}
                    className="bg-primary text-primary-foreground font-bold"
                  >
                    <Send className="size-3.5 mr-1.5" /> Encaminhar para Aba
                  </Button>
                </div>
              </div>
            ))}

            {docs.length === 0 && (
              <p className="py-8 text-center text-xs text-muted-foreground">
                Todos os documentos analisados já foram encaminhados.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* MODAL PARA ESCOLHER A ABA DE DESTINO */}
      <Dialog open={!!selectedDoc} onOpenChange={(open) => !open && setSelectedDoc(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Encaminhar Documento para o Sistema</DialogTitle>
            <DialogDescription>
              Escolha para qual módulo deseja enviar{" "}
              <strong>
                {selectedDoc?.emissor} ({selectedDoc ? brl(selectedDoc.amount) : ""})
              </strong>
              .
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Módulo de Destino</Label>
              <Select value={targetModule} onValueChange={(v: any) => setTargetModule(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="imovel">🏢 Vincular a um Imóvel (Patrimônio & Imóveis)</SelectItem>
                  <SelectItem value="obrigacao">📑 Enviar para Obrigações Financeiras</SelectItem>
                  <SelectItem value="conciliacao">🏛️ Enviar para Conciliação Bancária</SelectItem>
                  <SelectItem value="lancamento">💵 Criar Lançamento Financeiro</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* SE O DESTINO FOR IMÓVEL, MOSTRA SELETOR DE IMÓVEL */}
            {targetModule === "imovel" && (
              <div className="space-y-1.5 rounded-lg border border-border bg-secondary/30 p-3">
                <Label className="text-xs">Selecione o Imóvel deste Cliente</Label>
                {properties.length === 0 ? (
                  <p className="text-xs text-destructive">
                    Nenhum imóvel cadastrado. Cadastre em Patrimônio & Imóveis.
                  </p>
                ) : (
                  <Select value={selectedPropId} onValueChange={setSelectedPropId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o imóvel..." />
                    </SelectTrigger>
                    <SelectContent>
                      {properties.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name} ({p.address})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedDoc(null)}>
              Cancelar
            </Button>
            <Button onClick={handleConfirmForward} className="bg-primary text-primary-foreground font-bold">
              Confirmar Encaminhamento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
