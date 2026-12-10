"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    const result = await authClient.requestPasswordReset({ email, redirectTo: "/redefinir-senha" });
    if (result.error) setError(result.error.message ?? "Não foi possível solicitar a redefinição.");
    else setSent(true);
    setLoading(false);
  }

  if (sent) {
    return (
      <Alert variant="success" role="status" title="Solicitação enviada">
        Se existir uma conta com esse e-mail, o link de redefinição foi enviado. Em desenvolvimento
        sem SMTP, o link aparece no console do servidor.
      </Alert>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="space-y-1.5">
        <label htmlFor="email" className="text-sm font-medium">E-mail da conta</label>
        <Input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      {error && <Alert variant="destructive" role="alert">{error}</Alert>}
      <Button type="submit" loading={loading} className="w-full">
        {loading ? "Enviando..." : "Enviar link de redefinição"}
      </Button>
      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <CheckCircle2 aria-hidden className="size-4 text-success" />
        Não informamos se o e-mail existe na plataforma.
      </p>
    </form>
  );
}
