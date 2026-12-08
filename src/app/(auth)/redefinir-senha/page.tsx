import { AuthShell } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata = { title: "Redefinir senha" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return (
    <AuthShell
      title="Nova senha"
      description="Escolha uma senha com pelo menos 8 caracteres."
      backHref="/login"
      backLabel="Voltar para login"
    >
      <ResetPasswordForm token={token ?? ""} />
    </AuthShell>
  );
}
