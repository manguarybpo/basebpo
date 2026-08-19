import { useMemo, useState } from "react";
import { ArrowRight, Building2, CheckCircle2, Leaf, LogOut, Plus, Search, Trash2, User } from "lucide-react";
import { toast } from "sonner";
import { useActiveClient } from "@/context/client-context";
import { useSession } from "@/context/session-context";
import { useAuth } from "@/context/auth-context";
import { roleLabel } from "@/lib/roles";
import { segments } from "@/lib/segments";
import { brl } from "@/lib/format";
import { deleteClient } from "@/lib/remote";
import type { Client } from "@/lib/mock-data";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { NewClientDialog } from "@/components/NewClientDialog";

const kindLabel: Record<string, string> = {
  PF: "Pessoa Física",
  PJ: "Pessoa Jurídica",
  RURAL: "Produtor Rural",
};

export function ClientPicker() {
  const { clients, setClientId, refreshClients } = useActiveClient();
  const { user } = useSession();
  const { signOut, isMaster } = useAuth();
  const [q, setQ] = useState("");
  const [selectedSegment, setSelectedSegment] = useState<string>("todos");

  // Estado para exclusão segura com modal
  const [clientToDelete, setClientToDelete] = useState<Client | null>(null);
  const [deleting, setDeleting] = useState(false);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return clients.filter((c) => {
      const matchText =
        !term ||
        c.name.toLowerCase().includes(term) ||
        c.doc.toLowerCase().includes(term) ||
        c.city.toLowerCase().includes(term);

      const matchSegment = selectedSegment === "todos" || c.segment === selectedSegment;
      return matchText && matchSegment;
    });
  }, [clients, q, selectedSegment]);

  const totalSaldo = clients.reduce((acc, c) => acc + (c.balance || 0), 0);
  const totalPendencias = clients.reduce((acc, c) => acc + (c.pendingRecon || 0), 0);

  const handleConfirmDelete = async () => {
    if (!clientToDelete) return;
    setDeleting(true);
    try {
      await deleteClient(clientToDelete.id);
      await refreshClients();
      toast.success(`Cliente "${clientToDelete.name}" excluído com sucesso!`);
      setClientToDelete(null);
    } catch {
      toast.error("Não foi possível excluir o cliente.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 px-4 py-10 sm:px-8 relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute -left-20 -top-20 size-96 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
      <div className="absolute right-0 bottom-0 size-96 rounded-full bg-emerald-700/10 blur-3xl pointer-events-none" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b10_1px,transparent_1px),linear-gradient(to_bottom,#1e293b10_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none" />

      <div className="relative z-10 mx-auto max-w-5xl space-y-8">
        {/* HEADER SUPERIOR */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-500 text-slate-950 font-bold shadow-lg shadow-emerald-500/20">
              <Leaf className="size-5" />
            </span>
            <div>
              <p className="text-xl font-bold tracking-tight text-white font-display">BPO Flow</p>
              <p className="text-xs text-emerald-400 font-medium">Cockpit de Clientes & Produtores</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-semibold text-white">{user.name}</p>
              <p className="text-[11px] text-emerald-400">{isMaster ? "Super Administrador" : roleLabel[user.role]}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void signOut()}
              className="border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white gap-1.5 text-xs"
            >
              <LogOut className="size-3.5" /> Sair
            </Button>
          </div>
        </header>

        {/* BANNER DE BOAS-VINDAS */}
        <section className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-950/40 px-3 py-1 text-[11px] text-emerald-300">
              <CheckCircle2 className="size-3 text-emerald-400" /> Sessão Ativa
            </span>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-white font-display">
              Escolha a conta para operar
            </h1>
            <p className="mt-1 text-sm text-slate-400 max-w-xl">
              Todos os lançamentos, conciliações, extratos e documentos são isolados por cliente.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <NewClientDialog onCreated={setClientId} />
          </div>
        </section>

        {/* MÉTRICAS RÁPIDAS DA CARTEIRA */}
        <section className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 backdrop-blur-sm">
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Carteira Ativa</p>
            <p className="text-xl font-bold text-white mt-1">{clients.length} Clientes</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 backdrop-blur-sm">
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Saldo Consolidado</p>
            <p className="text-xl font-bold text-emerald-400 mt-1 num">{brl(totalSaldo)}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 backdrop-blur-sm col-span-2 sm:col-span-1">
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Pendências de Extrato</p>
            <p className="text-xl font-bold text-amber-400 mt-1">{totalPendencias} itens</p>
          </div>
        </section>

        {/* FILTROS E BUSCA */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="relative flex-1 min-w-[16rem]">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              className="pl-10 h-11 border-slate-800 bg-slate-900 text-slate-100 placeholder:text-slate-500 focus-visible:ring-emerald-500"
              placeholder="Buscar por nome, CPF/CNPJ ou cidade..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <Button
              size="sm"
              variant={selectedSegment === "todos" ? "default" : "outline"}
              onClick={() => setSelectedSegment("todos")}
              className={`text-xs h-9 ${selectedSegment === "todos" ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "border-slate-800 bg-slate-900 text-slate-300"}`}
            >
              Todos ({clients.length})
            </Button>
            <Button
              size="sm"
              variant={selectedSegment === "agro" ? "default" : "outline"}
              onClick={() => setSelectedSegment("agro")}
              className={`text-xs h-9 ${selectedSegment === "agro" ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "border-slate-800 bg-slate-900 text-slate-300"}`}
            >
              <Leaf className="size-3.5 mr-1" /> Agro
            </Button>
            <Button
              size="sm"
              variant={selectedSegment === "comercio" ? "default" : "outline"}
              onClick={() => setSelectedSegment("comercio")}
              className={`text-xs h-9 ${selectedSegment === "comercio" ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "border-slate-800 bg-slate-900 text-slate-300"}`}
            >
              Comércio
            </Button>
            <Button
              size="sm"
              variant={selectedSegment === "servicos" ? "default" : "outline"}
              onClick={() => setSelectedSegment("servicos")}
              className={`text-xs h-9 ${selectedSegment === "servicos" ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "border-slate-800 bg-slate-900 text-slate-300"}`}
            >
              Serviços
            </Button>
          </div>
        </div>

        {/* GRID DE CARDS DOS CLIENTES COM BOTÃO DE EXCLUIR */}
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((c) => (
            <div
              key={c.id}
              onClick={() => setClientId(c.id)}
              className="group relative cursor-pointer rounded-xl border border-slate-800 bg-slate-900/80 p-5 text-left transition-all hover:border-emerald-500/60 hover:bg-slate-900 hover:shadow-xl hover:shadow-emerald-950/20"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3.5 min-w-0">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-slate-300 group-hover:bg-emerald-500/10 group-hover:text-emerald-400 transition-colors">
                    {c.segment === "agro" ? (
                      <Leaf className="size-5" />
                    ) : c.kind === "PF" ? (
                      <User className="size-5" />
                    ) : (
                      <Building2 className="size-5" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-white group-hover:text-emerald-400 transition-colors text-base truncate">
                      {c.name}
                    </h3>
                    <p className="text-xs text-slate-400 num mt-0.5">
                      {kindLabel[c.kind]} · {c.doc || "Sem documento"}
                    </p>
                    <p className="text-xs text-slate-400 mt-1 truncate">
                      {c.city || "Palmas / TO"} ·{" "}
                      <span className="text-slate-300 font-medium">{segments[c.segment]?.label}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge
                    variant="outline"
                    className="border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-[10px] px-2 py-0.5"
                  >
                    {c.segment.toUpperCase()}
                  </Badge>

                  {/* BOTÃO DE EXCLUIR CLIENTE (APENAS ADMIN/MASTER) */}
                  {(isMaster || user.role === "admin") && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="size-8 p-0 text-slate-500 hover:text-destructive hover:bg-destructive/10"
                      onClick={(e) => {
                        e.stopPropagation();
                        setClientToDelete(c);
                      }}
                      title={`Excluir cliente ${c.name}`}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </div>
              </div>

              {/* RODAPÉ DO CARD */}
              <div className="mt-4 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <span className="text-slate-400">
                    Saldo: <strong className="text-white num font-bold">{brl(c.balance || 0)}</strong>
                  </span>
                  <span className="text-slate-400">
                    Conciliações: <strong className="text-amber-400 font-bold">{c.pendingRecon || 0}</strong>
                  </span>
                </div>

                <span className="flex items-center gap-1 text-emerald-400 text-xs font-semibold group-hover:translate-x-1 transition-transform">
                  Acessar <ArrowRight className="size-3.5" />
                </span>
              </div>
            </div>
          ))}

          {list.length === 0 ? (
            <div className="col-span-2 rounded-xl border border-dashed border-slate-800 p-12 text-center text-sm text-slate-400 space-y-3">
              <p>Nenhum cliente encontrado com os filtros atuais.</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setQ("");
                  setSelectedSegment("todos");
                }}
              >
                Limpar Busca
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      {/* MODAL DE CONFIRMAÇÃO DE EXCLUSÃO SEGURA */}
      <AlertDialog open={!!clientToDelete} onOpenChange={(open) => !open && setClientToDelete(null)}>
        <AlertDialogContent className="bg-slate-900 border-slate-800 text-slate-100">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-bold text-white">
              Excluir cliente "{clientToDelete?.name}"?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400 text-xs leading-relaxed">
              Esta ação removerá o cliente da carteira ativa. Lançamentos e extratos vinculados deixarão de ser
              exibidos. Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-slate-800 bg-slate-800 text-slate-300 hover:bg-slate-700">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={deleting}
              className="bg-destructive hover:bg-destructive/90 text-white font-bold"
            >
              {deleting ? "Excluindo..." : "Sim, Excluir Cliente"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
