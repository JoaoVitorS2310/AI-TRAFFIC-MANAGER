import { requireTenant } from "@/server/auth/tenant";
import { prisma } from "@/server/db/prisma";
import { MembersPanel } from "@/components/settings/members-panel";

export const metadata = { title: "Configurações" };

export default async function SettingsPage() {
  const tenant = await requireTenant();
  const subscription = await prisma.subscription.findUnique({
    where: { organizationId: tenant.organizationId },
    select: { planCode: true, status: true, currentPeriodEnd: true },
  });

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Configurações</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Organização <strong>{tenant.organizationName}</strong> · papel <strong>{tenant.role}</strong>
        </p>
      </div>

      <section className="rounded-xl border border-border bg-card p-6">
        <h2 className="text-lg font-semibold">Plano e conta</h2>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-muted-foreground">Plano atual</dt>
            <dd className="mt-1 font-medium">{subscription?.planCode ?? "BASIC"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Status</dt>
            <dd className="mt-1 font-medium">{subscription?.status ?? "Sem assinatura"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Integração Meta</dt>
            <dd className="mt-1 font-medium">Não conectada</dd>
          </div>
        </dl>
        <p className="mt-4 text-xs text-muted-foreground">
          Cobrança e limites por plano serão implementados na Etapa 9.
        </p>
      </section>

      <MembersPanel organizationId={tenant.organizationId} role={tenant.role} />
    </div>
  );
}
