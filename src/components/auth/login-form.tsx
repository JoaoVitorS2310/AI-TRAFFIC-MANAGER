"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FlaskConical } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";

export function LoginForm({
  callbackUrl = "/dashboard",
  demoAvailable = false,
}: {
  callbackUrl?: string;
  demoAvailable?: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const result = await authClient.signIn.email({ email, password, callbackURL: callbackUrl });
    if (result.error) {
      setError(result.error.message ?? "Não foi possível entrar. Verifique seus dados.");
      setLoading(false);
      return;
    }
    router.replace(callbackUrl);
    router.refresh();
  }

  async function enterDemo() {
    setError(null);
    setDemoLoading(true);
    try {
      const response = await fetch("/api/demo/login", { method: "POST" });
      const raw = await response.text();
      const payload = raw ? JSON.parse(raw) : {};
      if (!response.ok) throw new Error(payload.error ?? "Conta demo indisponível");
      router.replace("/dashboard");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível entrar na conta demo.");
      setDemoLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="space-y-1.5">
        <label htmlFor="email" className="text-sm font-medium">E-mail</label>
        <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@empresa.com" />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="password" className="text-sm font-medium">Senha</label>
        <Input id="password" type="password" autoComplete="current-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo de 8 caracteres" />
      </div>

      {error && <Alert variant="destructive" role="alert">{error}</Alert>}

      <Button type="submit" loading={loading} className="w-full">
        {loading ? "Entrando..." : "Entrar"}
      </Button>

      {demoAvailable && (
        <div className="relative py-1 text-center">
          <span className="relative z-10 bg-background px-3 text-xs text-muted-foreground">ou</span>
          <span aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-border" />
        </div>
      )}
      {demoAvailable && (
        <Button type="button" variant="outline" className="w-full" onClick={enterDemo} loading={demoLoading}>
          <FlaskConical aria-hidden /> Entrar com conta demo
        </Button>
      )}
      {demoAvailable && (
        <p className="text-center text-xs text-muted-foreground">
          Conta de desenvolvimento com dados de demonstração. Indisponível em produção.
        </p>
      )}

      <div className="flex justify-between text-sm text-muted-foreground">
        <Link href="/cadastro" transitionTypes={["nav-forward"]} className="underline underline-offset-4 hover:text-foreground">Criar conta</Link>
        <Link href="/recuperar-senha" transitionTypes={["nav-forward"]} className="underline underline-offset-4 hover:text-foreground">Esqueci minha senha</Link>
      </div>
    </form>
  );
}
