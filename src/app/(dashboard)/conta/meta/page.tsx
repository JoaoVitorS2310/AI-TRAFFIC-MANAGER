import Link from "next/link";
import { Check, CircleSlash, Link2, ShieldCheck } from "lucide-react";

import { PageHeader } from "@/components/ui/page-header";
import { Reveal } from "@/components/ui/reveal";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusPill } from "@/components/ui/status-pill";
import { Button } from "@/components/ui/button";
import { MetaConnectionPanel } from "@/components/settings/meta-connection";
import { getServerEnv, type ServerEnv } from "@/lib/env";
import { requireTenant } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";

export const metadata = {
  title: "Conexões",
  description: "Conecte a conta Meta que alimenta os números do painel e veja o que essa conexão pode ou não fazer.",
};

type PillTone = "neutral" | "success" | "warning" | "destructive" | "primary";

const statusMessages: Record<string, string> = {
  connected: "Conta Meta conectada com sucesso.",
  invalid_callback: "A autorização foi cancelada ou expirou. Tente novamente.",
  missing_scope: "A permissão ads_read não foi concedida. Conceda as permissões solicitadas.",
  forbidden: "Você não tem permissão para conectar contas nesta organização.",
  error: "Não foi possível concluir a conexão com a Meta.",
};

/**
 * Lista exatamente o que falta neste ambiente para concluir o login na Meta.
 * A chave de criptografia é necessária porque o token é guardado cifrado.
 */
function missingMetaConfig(env: ServerEnv) {
  const missing: Array<{ name: string; purpose: string }> = [];
  if (!env.META_APP_ID) missing.push({ name: "META_APP_ID", purpose: "identifica o aplicativo da Meta" });
  if (!env.META_APP_SECRET) missing.push({ name: "META_APP_SECRET", purpose: "assina a troca do código pelo token" });
  if (!env.META_OAUTH_REDIRECT_URI) {
    missing.push({ name: "META_OAUTH_REDIRECT_URI", purpose: "define para onde a Meta devolve o login" });
  }
  const encryptionKeyBytes = env.TOKEN_ENCRYPTION_KEY
    ? Buffer.from(env.TOKEN_ENCRYPTION_KEY, "base64").length
    : 0;
  if (encryptionKeyBytes !== 32) {
    missing.push({ name: "TOKEN_ENCRYPTION_KEY", purpose: "cifra o token salvo, com 32 bytes em base64" });
  }
  return missing;
}

function WhatConnectionDoes() {
  return (
    <Card>
      <CardHeader>
        <h2 className="text-lg font-semibold leading-tight text-balance">
          O que a conexão com a Meta faz
        </h2>
        <CardDescription className="text-base">
          A conexão serve para ler os números da sua conta de anúncios. Ela não substitui a sua decisão em
          nenhuma etapa.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6 border-t border-border pt-6 sm:grid-cols-2">
        <div>
          <h3 className="text-base font-semibold">Com a conta conectada</h3>
          <ul className="mt-3 flex flex-col gap-3">
            {[
              "Lê campanhas, conjuntos, anúncios e métricas pela API oficial da Meta.",
              "Traz esses números para o painel, os relatórios e as leituras da IA.",
              "Guarda o token de acesso cifrado no servidor. Sua senha da Meta nunca passa por aqui.",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2 text-base leading-relaxed">
                <Check aria-hidden className="mt-1 size-4 shrink-0 text-success" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-base font-semibold">O que ela não permite</h3>
          <ul className="mt-3 flex flex-col gap-3">
            {[
              "Não publica nada sozinha. Publicar uma campanha exige a sua confirmação explícita e a permissão ads_management.",
              "Não muda orçamento nem pausa anúncios sem uma aprovação sua registrada.",
              "Não cria conta, não simula conexão e não guarda a sua senha da Meta.",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2 text-base leading-relaxed">
                <CircleSlash aria-hidden className="mt-1 size-4 shrink-0 text-warning" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}

export default async function ConexoesPage({
  searchParams,
}: {
  searchParams: Promise<{ meta?: string }>;
}) {
  const tenant = await requireTenant();
  const query = await searchParams;
  const statusMessage = query.meta ? (statusMessages[query.meta] ?? null) : null;

  const env = getServerEnv();
  const missing = missingMetaConfig(env);
  const configured = missing.length === 0;

  const [connections, accounts] = await Promise.all([
    prisma.metaConnection.findMany({
      where: { organizationId: tenant.organizationId },
      orderBy: { connectedAt: "desc" },
      take: 5,
      select: { id: true, metaUserId: true, scopes: true, status: true, connectedAt: true, tokenExpiresAt: true },
    }),
    prisma.adAccount.findMany({
      where: { organizationId: tenant.organizationId },
      orderBy: { createdAt: "desc" },
      select: { id: true, metaAccountId: true, name: true, lastSyncedAt: true },
    }),
  ]);

  const active = connections.find((connection) => connection.status === "ACTIVE");
  const connected = Boolean(active && (!active.tokenExpiresAt || active.tokenExpiresAt.getTime() > Date.now()));
  const status: { label: string; tone: PillTone } = !configured
    ? { label: "Não configurada", tone: "warning" }
    : connected
      ? { label: "Conectada", tone: "success" }
      : active
        ? { label: "Conexão expirada", tone: "warning" }
        : { label: "Não conectada", tone: "neutral" };

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Conexões"
        description="A conta Meta é a fonte dos números do painel. Nada é publicado ou alterado sem a sua aprovação."
        breadcrumb={[{ label: "Painel", href: "/dashboard" }, { label: "Conta" }, { label: "Conexões" }]}
      />

      <Reveal>
        <WhatConnectionDoes />
      </Reveal>

      <Reveal delay={0.06}>
        <section aria-labelledby="conta-meta-title" className="flex flex-col gap-4">
          <h2 id="conta-meta-title" className="text-lg font-semibold tracking-[-0.01em]">
            Conta Meta
          </h2>
          <Card>
            <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  {connected ? <ShieldCheck aria-hidden className="size-5" /> : <Link2 aria-hidden className="size-5" />}
                </span>
                <div className="min-w-0">
                  <CardTitle className="text-lg">Conta de anúncios</CardTitle>
                  <CardDescription className="mt-1 text-base">
                    Login pelo OAuth oficial da Meta. Nenhuma conta é simulada e nenhum token aparece nesta
                    tela.
                  </CardDescription>
                </div>
              </div>
              <StatusPill label={status.label} tone={status.tone} />
            </CardHeader>

            <CardContent className="flex flex-col gap-5 border-t border-border pt-6">
              {!configured && (
                <div className="flex flex-col gap-3 rounded-xl border border-warning/40 bg-warning/10 p-5">
                  <p className="text-base font-semibold text-warning">
                    Integração ainda não configurada neste ambiente
                  </p>
                  <p className="max-w-prose text-base leading-relaxed">
                    Sem essas variáveis o botão de conexão não funcionaria, então ele não aparece. Falta
                    configurar:
                  </p>
                  <ul className="flex flex-col gap-2">
                    {missing.map((item) => (
                      <li key={item.name} className="flex flex-wrap items-baseline gap-x-2 text-base">
                        <code className="rounded-sm bg-surface-2 px-1.5 py-0.5 font-mono text-sm text-foreground">
                          {item.name}
                        </code>
                        <span className="text-muted-foreground">{item.purpose}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="max-w-prose text-base leading-relaxed text-muted-foreground">
                    Essas variáveis ficam só no servidor. Nada foi simulado nesta página.
                  </p>
                  <div>
                    <Button asChild variant="outline">
                      <Link href="/ajuda/meta-ads">Ver o guia de configuração</Link>
                    </Button>
                  </div>
                </div>
              )}

              {statusMessage && (
                <p role="status" className="text-base leading-relaxed text-muted-foreground">
                  {statusMessage}
                </p>
              )}

              {(configured || connections.length > 0) && (
                <MetaConnectionPanel
                  configured={configured}
                  connections={connections.map((connection) => ({
                    ...connection,
                    connectedAt: connection.connectedAt.toISOString(),
                    tokenExpiresAt: connection.tokenExpiresAt?.toISOString() ?? null,
                  }))}
                  accounts={accounts.map((account) => ({
                    ...account,
                    lastSyncedAt: account.lastSyncedAt?.toISOString() ?? null,
                  }))}
                  statusMessage={null}
                />
              )}

            </CardContent>
          </Card>
        </section>
      </Reveal>
    </div>
  );
}
