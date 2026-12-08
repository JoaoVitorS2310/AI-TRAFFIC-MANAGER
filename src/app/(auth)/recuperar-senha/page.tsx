import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata = { title: "Recuperar senha" };

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Recuperar acesso"
      description="Enviaremos um link para redefinir sua senha. Por segurança, não informamos se o e-mail existe na plataforma."
      backHref="/login"
      backLabel="Voltar para login"
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
