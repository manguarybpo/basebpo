import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Download, History, RefreshCw, Search, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/context/auth-context";
import { fetchAuditLogs, type AuditLogRow } from "@/lib/remote";
import { dateBR } from "@/lib/format";

export const Route = createFileRoute("/auditoria")({
  head: () => ({
    meta: [
      { title: "Trilha de Auditoria — BPO Flow" },
      {
        name: "description",
        content:
          "Registro completo de governança: quem fez o quê, quando e para qual usuário, com filtros por ação, responsável e período.",
      },
      { property: "og:title", content: "Trilha de Auditoria — BPO Flow" },
      {
        property: "og:description",
        content: "Histórico imutável de aprovações, bloqueios e mudanças de papel na plataforma BPO Flow.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuditoriaPage,
});

const actionLabel: Record<string, string> = {
  APROVACAO: "Aprovação",
  BLOQUEIO: "Bloqueio",
  MUDANCA_PAPEL: "Mudança de papel",
  DESBLOQUEIO_TEMP: "Desbloqueio temporário",
};

function actionStyle(action: string) {
  if (action === "APROVACAO") return "bg-emerald-500/10 text-emerald-600 border-emerald-500/30";
  if (action === "DESBLOQUEIO_TEMP") return "bg-purple-500/10 text-purple-600 border-purple-500/30";
  if (action === "MUDANCA_PAPEL") return "bg-sky-500/10 text-sky-600 border-sky-500/30";
  return "bg-destructive/10 text-destructive border-destructive/30";
}

function AuditoriaPage() {
  const { isMaster } = useAuth();
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("todas");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      setLogs(await fetchAuditLogs());
      setError(null);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Falha ao carregar a trilha de auditoria.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isMaster) {
      setLoading(false);
      return;
    }
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMaster]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      if (action !== "todas" && l.action !== action) return false;
      const day = l.created_at.slice(0, 10);
      if (from && day < from) return false;
      if (to && day > to) return false;
      if (!q) return true;
      return [l.actor_email, l.target_email, l.action, l.details, l.justification ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [logs, search, action, from, to]);

  const exportCsv = () => {
    const head = ["Data/Hora", "Responsável", "Usuário alvo", "Ação", "Detalhes", "Justificativa", "Válido até"];
    const rows = filtered.map((l) => [
      new Date(l.created_at).toLocaleString("pt-BR"),
      l.actor_email,
      l.target_email,
      actionLabel[l.action] ?? l.action,
      l.details,
      l.justification ?? "",
      l.valid_until ? dateBR(l.valid_until.slice(0, 10)) : "",
    ]);
    const csv = [head, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\n");
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `auditoria-governanca-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!isMaster) {
    return (
      <AppShell title="Acesso Restrito">
        <div className="panel flex flex-col items-center gap-3 p-12 text-center">
          <ShieldAlert className="size-10 text-destructive" />
          <h2 className="text-lg font-bold">Trilha de auditoria restrita</h2>
          <p className="max-w-md text-xs text-muted-foreground">
            Apenas Super Administradores podem consultar o histórico de governança da plataforma.
          </p>
          <Link to="/">
            <Button size="sm" className="mt-2">
              Voltar ao Painel Principal
            </Button>
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Trilha de Auditoria"
      subtitle="Quem fez o quê, quando e para qual usuário — registro imutável de governança"
      actions={
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" className="h-8 gap-1 text-xs" onClick={() => void load()}>
            <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} /> Atualizar
          </Button>
          <Button size="sm" className="h-8 gap-1 text-xs" onClick={exportCsv} disabled={filtered.length === 0}>
            <Download className="size-3.5" /> Exportar CSV
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="panel grid gap-3 p-4 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar por responsável, usuário, ação ou motivo..."
              className="h-9 pl-8 text-xs"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={action} onValueChange={setAction}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas as ações</SelectItem>
              <SelectItem value="APROVACAO">Aprovação</SelectItem>
              <SelectItem value="BLOQUEIO">Bloqueio</SelectItem>
              <SelectItem value="MUDANCA_PAPEL">Mudança de papel</SelectItem>
              <SelectItem value="DESBLOQUEIO_TEMP">Desbloqueio temporário</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex items-center gap-2">
            <Input type="date" className="h-9 text-xs" value={from} onChange={(e) => setFrom(e.target.value)} />
            <span className="text-xs text-muted-foreground">até</span>
            <Input type="date" className="h-9 text-xs" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
        </div>

        {error && (
          <div className="panel border border-destructive/30 bg-destructive/5 p-4 text-xs text-destructive">
            {error}
          </div>
        )}

        <div className="panel overflow-x-auto border border-border">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-secondary/30 text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Quando</th>
                <th className="px-4 py-3">Responsável</th>
                <th className="px-4 py-3">Usuário alvo</th>
                <th className="px-4 py-3">Ação</th>
                <th className="px-4 py-3">Detalhes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filtered.map((l) => (
                <tr key={l.id} className="align-top transition-colors hover:bg-secondary/30">
                  <td className="num px-4 py-3 font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                    {new Date(l.created_at).toLocaleString("pt-BR")}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium">{l.actor_email}</td>
                  <td className="px-4 py-3 text-xs">{l.target_email}</td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className={`text-[10px] ${actionStyle(l.action)}`}>
                      {actionLabel[l.action] ?? l.action}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <p className="font-medium text-foreground">{l.details}</p>
                    {l.justification && <p className="text-muted-foreground">Motivo: “{l.justification}”</p>}
                    {l.valid_until && (
                      <p className="text-purple-600">Válido até {dateBR(l.valid_until.slice(0, 10))}</p>
                    )}
                  </td>
                </tr>
              ))}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-xs text-muted-foreground">
                    <History className="mx-auto mb-2 size-6 opacity-40" />
                    Nenhum registro encontrado com os filtros atuais.
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-xs text-muted-foreground">
                    Carregando registros…
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p className="text-center text-[11px] text-muted-foreground">
          {filtered.length} de {logs.length} registros exibidos
        </p>
      </div>
    </AppShell>
  );
}
