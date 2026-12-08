import { AuthShell } from "@/components/auth/auth-shell";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata = { title: "Criar conta" };

export default function SignupPage() {
  return (
    <AuthShell
      title="Crie sua conta"
      description="Depois você criará a organização que reunirá suas contas de anúncios e sua equipe."
      backHref="/login"
      backLabel="Já tenho conta"
    >
      <SignupForm />
    </AuthShell>
  );
}
