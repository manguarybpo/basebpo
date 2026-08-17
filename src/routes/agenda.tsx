import { createFileRoute } from "@tanstack/react-router";
import { useState, type DragEvent } from "react";
import { KanbanSquare, Plus } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { ClientScopeNote } from "@/components/ClientScopeNote";
import { useActiveClient } from "@/context/client-context";
import { useOperacoes } from "@/context/operacoes-context";
import { taskColumns, type TaskColumn } from "@/lib/operacoes";
import { dateBR } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/agenda")({
  head: () => ({
    meta: [
      { title: "Agenda do operador — BPO Flow" },
      { name: "description", content: "Quadro estilo kanban com as tarefas do operador de BPO: conciliação, tributos, documentos e fechamentos por cliente." },
      { property: "og:title", content: "Agenda do operador — BPO Flow" },
      { property: "og:description", content: "Organize a rotina do BPO em colunas e arraste as tarefas entre etapas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AgendaPage,
});

const priorityStyle: Record<string, string> = {
  alta: "border-destructive/30 bg-destructive/10 text-destructive",
  media: "border-warning/30 bg-warning/10 text-warning",
  baixa: "border-border text-muted-foreground",
};

function AgendaPage() {
  const { scopedClientIds, clients, client, scope } = useActiveClient();
  const { tasks, moveTask, addTask } = useOperacoes();
  const [dragId, setDragId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [owner, setOwner] = useState("Marina");
  const visible = tasks.filter((t) => scopedClientIds.includes(t.clientId));

  const onDrop = (e: DragEvent<HTMLDivElement>, column: TaskColumn) => {
    e.preventDefault();
    if (!dragId) return;
    moveTask(dragId, column);
    setDragId(null);
    toast.success(`Tarefa movida para “${taskColumns.find((c) => c.id === column)?.label}”`);
  };

  return (
    <AppShell
      title="Agenda do operador"
      subtitle="Quadro de tarefas do BPO — arraste os cartões entre as etapas"
      actions={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="size-4" /> Nova tarefa
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nova tarefa — {client.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="task-title">Título</Label>
                <Input id="task-title" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="task-owner">Responsável</Label>
                <Input id="task-owner" value={owner} onChange={(e) => setOwner(e.target.value)} />
              </div>
            </div>
            <DialogFooter>
              <Button
                onClick={() => {
                  if (!title.trim()) return;
                  addTask({
                    clientId: client.id,
                    title: title.trim(),
                    column: "backlog",
                    due: new Date().toISOString().slice(0, 10),
                    owner,
                    priority: "media",
                    tag: "Geral",
                  });
                  setTitle("");
                  setOpen(false);
                  toast.success("Tarefa criada no Backlog");
                }}
              >
                Criar tarefa
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      }
    >
      <ClientScopeNote />
      <div className="flex gap-3 overflow-x-auto pb-4">
        {taskColumns.map((col) => {
          const items = visible.filter((t) => t.column === col.id);
          return (
            <div
              key={col.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => onDrop(e, col.id)}
              className="panel min-w-[16rem] flex-1 p-3"
            >
              <header className="mb-3 flex items-center justify-between">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <KanbanSquare className="size-4 text-primary" /> {col.label}
                </p>
                <span className="num text-xs text-muted-foreground">{items.length}</span>
              </header>
              <ul className="space-y-2">
                {items.map((t) => (
                  <li
                    key={t.id}
                    draggable
                    onDragStart={() => setDragId(t.id)}
                    className="cursor-grab rounded-md border border-border bg-secondary/30 p-3 active:cursor-grabbing"
                  >
                    <p className="text-sm font-medium">{t.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {dateBR(t.due)} · {t.owner}
                      {scope === "todos"
                        ? ` · ${clients.find((c) => c.id === t.clientId)?.name ?? ""}`
                        : ""}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Badge variant="outline" className={priorityStyle[t.priority]}>
                        {t.priority}
                      </Badge>
                      <Badge variant="outline" className="text-muted-foreground">
                        {t.tag}
                      </Badge>
                    </div>
                  </li>
                ))}
                {items.length === 0 ? (
                  <li className="rounded-md border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                    Solte um cartão aqui
                  </li>
                ) : null}
              </ul>
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}