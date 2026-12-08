import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { getServerEnv } from "@/lib/env";

export const metadata = { title: "Entrar" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const [{ callbackUrl }, env] = await Promise.all([searchParams, Promise.resolve(getServerEnv())]);
  const safeCallback =
    callbackUrl?.startsWith("/") && !callbackUrl.startsWith("//") ? callbackUrl : "/dashboard";
  const demoAvailable = env.NODE_ENV !== "production" && env.DEV_MAIL_FALLBACK === "true";

  return (
    <AuthShell
      title="Bem-vindo de volta"
      description="Entre com sua conta para acessar o painel da sua organização."
      backHref="/"
      backLabel="Voltar ao site"
    >
      <LoginForm callbackUrl={safeCallback} demoAvailable={demoAvailable} />
    </AuthShell>
  );
}
