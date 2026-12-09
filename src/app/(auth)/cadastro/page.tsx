import { AuthShell } from "@/components/auth/auth-shell";
import { SignupForm } from "@/components/auth/signup-form";
import { isPlanCode } from "@/lib/plans/catalog";

export const metadata = { title: "Criar conta" };

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ plano?: string; ciclo?: string }>;
}) {
  const { plano, ciclo } = await searchParams;
  const plan = plano && isPlanCode(plano) ? plano : undefined;
  const cycle = ciclo === "anual" ? "annual" : "monthly";

  return (
    <AuthShell
      title="Crie sua conta"
      description={plan
        ? "Crie sua conta com e-mail e senha. Na próxima etapa você confirma o plano e finaliza o pagamento."
        : "Depois você criará a organização que reunirá suas contas de anúncios e sua equipe."}
      backHref="/login"
      backLabel="Já tenho conta"
    >
      <SignupForm plan={plan} cycle={cycle} />
    </AuthShell>
  );
}
