import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  CheckCircle2,
  FileCode2,
  FileSpreadsheet,
  FileText,
  FileUp,
  Landmark,
  Paperclip,
  Plus,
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

export const Route = createFileRoute("/documentos")({
  head: () => ({
    meta: [
      { title: "Leitor IA de Documentos — BPO Flow" },
      {
        name: "description",
        content: "Extração inteligente de faturas, boletos e notas com encaminhamento para conciliação.",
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
};

export function DocumentosPage() {
  const { client } = useActiveClient();
  const linesKey = `agrobpo:banklines:${client.id}`;

  const [docs, setDocs] = useState<AnalyzedDoc[]>([
    {
      id: "doc-1",
      filename: "fatura BRK 8-2026.pdf",
      emissor: "BRK Ambiental",
      type: "guia",
      amount: 263.97,
      due: "2026-08-21",
      confidence: 99,
    },
    {
      id: "doc-2",
      filename: "fatura_energisa_08_2026.pdf",
      emissor: "Energisa Tocantins",
      type: "guia",
      amount: 378.37,
      due: "2026-08-26",
      confidence: 98,
    },
  ]);

  const [isDragging, setIsDragging] = useState(false);

  // ENVIAR DOCUMENTO DIRETAMENTE PARA A CONCILIAÇÃO BANCÁRIA
  const handleSendToReconciliation = (doc: AnalyzedDoc) => {
    try {
      const saved = localStorage.getItem(linesKey);
      const currentLines = saved ? JSON.parse(saved) : [];

      const newLine = {
        id: `ia-${Date.now()}`,
        clientId: client.id,
        date: doc.due,
        description: `IA Extrato: ${doc.emissor} (${doc.filename})`,
        amount: -doc.amount,
        account: "Conta Bancária",
        kind: "manual",
      };

      localStorage.setItem(linesKey, JSON.stringify([newLine, ...currentLines]));
      toast.success(`Documento "${doc.emissor}" enviado para a tela de Conciliação!`);
    } catch {
      toast.error("Erro ao encaminhar.");
    }
  };

  return (
    <AppShell
      title="Leitor IA de Documentos"
      subtitle={`Extração de dados de PDFs, faturas e boletos · Cliente: ${client.name}`}
    >
      <div className="space-y-6">
        {/* DROPZONE DE DOCUMENTOS */}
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
                emissor: f.name.replace(/\.pdf$/i, ""),
                type: "guia",
                amount: 150.0,
                due: "2026-08-28",
                confidence: 96,
              };
              setDocs((prev) => [newDoc, ...prev]);
              toast.success(`Documento "${f.name}" lido e analisado pela IA!`);
            }
          }}
          className={`panel p-8 text-center border-2 border-dashed transition-all cursor-pointer ${
            isDragging ? "border-primary bg-primary/10" : "border-border hover:bg-secondary/30"
          }`}
        >
          <Sparkles className="mx-auto size-10 text-primary mb-2 animate-pulse" />
          <p className="font-bold text-sm text-foreground">Arraste contas, boletos ou extratos em PDF aqui</p>
          <p className="text-xs text-muted-foreground mt-1">
            A IA extrairá favorecido, valor e vencimento automaticamente.
          </p>
        </div>

        {/* LISTA DE DOCUMENTOS COM BOTÃO DE ENVIAR PARA CONCILIAÇÃO */}
        <div className="panel p-5 space-y-4">
          <h3 className="text-sm font-bold">Documentos Analisados Prontos para Encaminhar</h3>
          <div className="divide-y divide-border text-sm">
            {docs.map((d) => (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-medium">{d.emissor}</p>
                  <p className="text-xs text-muted-foreground">
                    {d.filename} · vence {dateBR(d.due)} · IA {d.confidence}%
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="num font-bold text-foreground">{brl(d.amount)}</span>
                  <Button size="sm" onClick={() => handleSendToReconciliation(d)}>
                    <Landmark className="size-3.5 mr-1" /> Enviar para Conciliação
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
