import { LoginSso } from "@/components/auth/login-sso";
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

  return <LoginSso callbackUrl={safeCallback} demoAvailable={demoAvailable} />;
}
