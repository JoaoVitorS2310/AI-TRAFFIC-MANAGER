"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink, Loader2, RefreshCw, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type ConnectionView = {
  id: string;
  metaUserId: string | null;
  scopes: string[];
  status: string;
  connectedAt: string;
  tokenExpiresAt: string | null;
};

type AccountView = {
  id: string;
  metaAccountId: string;
  name: string;
  lastSyncedAt: string | null;
};

export function MetaConnectionPanel({
  configured,
  connections,
  accounts,
  statusMessage,
}: {
  configured: boolean;
  connections: ConnectionView[];
  accounts: AccountView[];
  statusMessage: string | null;
}) {
  const [accountId, setAccountId] = useState("");
  const [loading, setLoading] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const active = connections.find((connection) => connection.status === "ACTIVE");

  async function disconnect() {
    if (!active) return;
    setDisconnecting(true);
    setMessage(null);
    try {
      const response = await fetch("/api/integrations/meta/disconnect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ connectionId: active.id }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Não foi possível desconectar.");
      setMessage("Integração desconectada. Você pode voltar a conectar quando quiser.");
      window.location.reload();
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Não foi possível desconectar.");
      setDisconnecting(false);
    }
  }

  async function sync() {
    if (!active || !accountId.trim()) return;
    setLoading(true);
    setMessage(null);
    try {
      const response = await fetch("/api/integrations/meta/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          connectionId: active.id,
          metaAccountId: accountId.trim().replace(/^act_/, ""),
          days: 30,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Falha na sincronização");
      setMessage(
        `Sincronização concluída: ${payload.result.campaigns} campanhas, ${payload.result.adSets} conjuntos, ${payload.result.ads} anúncios e ${payload.result.metricRows} registros de métricas.`,
      );
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Não foi possível sincronizar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">
            Conexão OAuth oficial. Tokens são cifrados no servidor e nunca exibidos aqui.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {configured && !active && (
            <Button asChild>
              <a href="/api/integrations/meta/oauth/start">
                Conectar conta <ExternalLink aria-hidden className="size-4" />
              </a>
            </Button>
          )}
          {configured && active && (
            <Button asChild variant="outline">
              <a href="/api/integrations/meta/oauth/start">
                Trocar token <ExternalLink aria-hidden className="size-4" />
              </a>
            </Button>
          )}
          <Button asChild variant="ghost">
            <Link href="/ajuda/meta-ads">Como fazer?</Link>
          </Button>
        </div>
      </div>

      {!configured && (
        <div className="mt-5 flex gap-3 rounded-lg border border-warning/40 bg-warning/10 p-4 text-sm">
          <ShieldAlert aria-hidden className="size-4 shrink-0 text-warning" />
          <p>
            Credenciais não configuradas. Defina <code>META_APP_ID</code>,{" "}
            <code>META_APP_SECRET</code> e <code>META_OAUTH_REDIRECT_URI</code>. Nenhuma conexão
            simulada é criada.
          </p>
        </div>
      )}

      {statusMessage && <p role="status" className="mt-4 text-sm text-muted-foreground">{statusMessage}</p>}

      {active && (
        <div className="mt-5 space-y-4">
          <dl className="grid gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-muted-foreground">Status</dt>
              <dd className="mt-1 font-medium text-success">Conectada</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">ID Meta</dt>
              <dd className="mt-1 font-medium">{active.metaUserId ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Permissões</dt>
              <dd className="mt-1 font-medium">{active.scopes.join(", ") || "—"}</dd>
            </div>
          </dl>

          {accounts.length > 0 && (
            <ul className="space-y-2 text-sm">
              {accounts.map((account) => (
                <li key={account.id} className="flex justify-between rounded-lg bg-muted/60 px-3 py-2">
                  <span>{account.name}</span>
                  <span className="text-muted-foreground">
                    {account.lastSyncedAt ? `Sincronizado em ${new Date(account.lastSyncedAt).toLocaleString("pt-BR")}` : "Aguardando primeira sincronização"}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-col gap-3 sm:flex-row">
            <Input
              value={accountId}
              onChange={(event) => setAccountId(event.target.value)}
              placeholder="ID da conta de anúncios (ex.: 123456789)"
              aria-label="ID da conta de anúncios"
            />
            <Button onClick={sync} disabled={loading || !accountId.trim()} className="shrink-0">
              {loading ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <RefreshCw aria-hidden className="size-4" />}
              Sincronizar 30 dias
            </Button>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-border pt-4">
            <Button variant="outline" onClick={() => void disconnect()} disabled={disconnecting}>
              {disconnecting ? <Loader2 aria-hidden className="size-4 animate-spin" /> : null}
              Desconectar integração
            </Button>
          </div>
          {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}
        </div>
      )}
    </section>
  );
}
