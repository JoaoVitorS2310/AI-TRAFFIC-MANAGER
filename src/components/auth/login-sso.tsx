"use client";

import { useState, type CSSProperties, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, FlaskConical, Loader2, ShieldCheck, Sparkles } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";

const BG_URL =
  "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=2000&q=80";

const pageStyle: CSSProperties = {
  backgroundImage: `linear-gradient(135deg, rgba(6,24,47,.94), rgba(10,44,84,.86)), url("${BG_URL}")`,
  backgroundSize: "cover",
  backgroundPosition: "center",
};

type SSOProvider = { name: string; abbr: string };
const SSO_PROVIDERS: Record<string, SSOProvider> = {
  "google.com": { name: "Google Workspace", abbr: "G" },
  "microsoft.com": { name: "Microsoft Entra ID", abbr: "M" },
  "okta.com": { name: "Okta", abbr: "O" },
  "meta.com": { name: "Meta SSO", abbr: "M" },
  "apple.com": { name: "Apple Business", abbr: "A" },
};

function getProvider(email: string) {
  const domain = email.split("@")[1]?.toLowerCase();
  return domain ? (SSO_PROVIDERS[domain] ?? null) : null;
}
function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

type Step = "email" | "sso-confirm" | "password-fallback";

export function LoginSso({ callbackUrl = "/dashboard", demoAvailable = false }: { callbackUrl?: string; demoAvailable?: boolean }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginFailed, setLoginFailed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const provider = getProvider(email);
  const emailValid = isValidEmail(email);

  async function signIn() {
    if (!password) {
      setLoginFailed(true);
      return;
    }
    setError(null);
    setLoginFailed(false);
    setIsLoading(true);
    const result = await authClient.signIn.email({ email, password, callbackURL: callbackUrl });
    if (result.error) {
      setError(result.error.message ?? "Não foi possível entrar. Verifique seus dados.");
      setLoginFailed(true);
      setIsLoading(false);
      return;
    }
    router.replace(callbackUrl);
    router.refresh();
  }

  function handleContinue() {
    if (!emailValid) return;
    if (provider) setStep("sso-confirm");
    else void signIn();
  }

  function handleBack() {
    setStep("email");
    setLoginFailed(false);
    setError(null);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") handleContinue();
  }

  async function enterDemo() {
    setError(null);
    setDemoLoading(true);
    try {
      const response = await fetch("/api/demo/login", { method: "POST" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error ?? "Conta demo indisponível");
      router.replace("/dashboard");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível entrar na conta demo.");
      setDemoLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen w-full items-center justify-center overflow-hidden px-4 py-10" style={pageStyle}>
      <div aria-hidden className="auth-light" />
      <div aria-hidden className="auth-orbit absolute -left-40 top-1/3 size-[30rem] rounded-full bg-[radial-gradient(circle,rgba(53,224,208,.14),transparent_65%)] blur-2xl" />
      <div className="absolute left-6 top-6 flex items-center gap-2 text-sm font-semibold text-white">
        <span className="flex size-9 items-center justify-center rounded-lg bg-white/15 backdrop-blur">
          <Sparkles aria-hidden className="size-5" />
        </span>
        AI Traffic Manager
      </div>
      <Link href="/" className="absolute right-6 top-6 inline-flex items-center gap-2 text-sm text-white/80 transition-colors ">
        <ArrowLeft aria-hidden className="size-4" /> Voltar ao site
      </Link>

      <div className="relative z-10 grid w-full max-w-5xl items-center gap-10 lg:grid-cols-2">
        <div className="text-white">
          <span className="auth-line-in inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs backdrop-blur">
            <Sparkles aria-hidden className="size-3" /> Plataforma premium de tráfego pago
          </span>
          <h1 className="auth-line-in mt-4 text-3xl font-normal leading-[1.08] tracking-[-0.04em] sm:text-5xl">
            Crescimento com<br />evidência, não<br />achismo.
          </h1>
          <p className="auth-line-in mt-4 max-w-md text-sm leading-relaxed text-white/75 sm:mt-6 sm:text-base">
            Conecte sua conta de anúncios, entenda cada real investido e aprove cada mudança antes que ela aconteça.
          </p>
          <div className="auth-line-in mt-5 flex flex-wrap gap-x-6 gap-y-2 text-xs text-white/70 sm:mt-8 sm:text-sm">
            <span className="flex items-center gap-2"><ShieldCheck aria-hidden className="size-4" /> Aprovação humana</span>
            <span className="flex items-center gap-2"><Sparkles aria-hidden className="size-4" /> IA especializada em Meta Ads</span>
          </div>
        </div>

        <Card className="auth-card-in w-full max-w-md justify-self-center border-white/15 bg-card/95 shadow-2xl backdrop-blur-lg">
          <CardContent className="p-7">
            <div key={step} className="auth-step-in">
            {step === "email" && (
              <form className="flex flex-col gap-4" onSubmit={(event: FormEvent) => { event.preventDefault(); handleContinue(); }}>
                <h2 className="text-3xl font-semibold tracking-tight">Bem-vindo de volta</h2>
                <p className="text-sm text-muted-foreground">Informe seus dados para acessar sua organização.</p>
                <div className="space-y-1.5">
                  <label htmlFor="email" className="text-sm font-medium">E-mail corporativo</label>
                  <Input id="email" type="email" autoComplete="email" placeholder="voce@empresa.com" value={email} onChange={(event) => setEmail(event.target.value)} onKeyDown={onKeyDown} />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="password-login" className="text-sm font-medium">Senha</label>
                  <Input id="password-login" type="password" autoComplete="current-password" placeholder="Sua senha" value={password} onChange={(event) => { setPassword(event.target.value); setLoginFailed(false); }} />
                </div>
                {loginFailed && <p role="alert" className="text-xs text-destructive">Verifique a senha e tente novamente.</p>}
                {error && <Alert variant="destructive" role="alert">{error}</Alert>}
                <Button type="submit" size="lg" className="w-full" disabled={!emailValid || isLoading}>
                  {isLoading ? <Loader2 aria-hidden className="animate-spin" /> : <ArrowRight aria-hidden />} Entrar
                </Button>
                <div className="relative py-1 text-center">
                  <span className="relative z-10 bg-card px-3 text-xs text-muted-foreground">ou</span>
                  <span aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-border" />
                </div>
                <Button type="button" variant="outline" size="lg" className="w-full" onClick={handleContinue} disabled={!emailValid}>
                  <ShieldCheck aria-hidden /> Continuar com SSO
                </Button>
                <div className="flex justify-between text-sm text-muted-foreground">
                  <Link href="/cadastro" className="underline underline-offset-4 ">Criar conta</Link>
                  <Link href="/recuperar-senha" className="underline underline-offset-4 ">Esqueci minha senha</Link>
                </div>
              </form>
            )}

            {step === "sso-confirm" && provider && (
              <div className="flex flex-col gap-4">
                <span aria-hidden className="flex size-12 items-center justify-center rounded-xl bg-primary-soft text-lg font-semibold text-primary">{provider.abbr}</span>
                <div>
                  <h2 className="text-2xl font-semibold tracking-tight">Entrar com {provider.name}</h2>
                  <p className="mt-2 text-sm text-muted-foreground">Você será autenticado com a conta {email}.</p>
                </div>
                <div className="rounded-lg border border-border bg-muted/50 p-4 text-xs text-muted-foreground">
                  <ShieldCheck aria-hidden className="mb-2 size-4 text-primary" />
                  {provider.name} · {email}
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="sso-password" className="text-sm font-medium">Senha da conta</label>
                  <Input id="sso-password" type="password" placeholder="Sua senha" value={password} onChange={(event) => { setPassword(event.target.value); setLoginFailed(false); }} />
                </div>
                {loginFailed && <p role="alert" className="text-xs text-destructive">Informe sua senha para continuar.</p>}
                {error && <Alert variant="destructive" role="alert">{error}</Alert>}
                <Button size="lg" className="w-full" onClick={() => void signIn()} disabled={isLoading}>
                  {isLoading ? <Loader2 aria-hidden className="animate-spin" /> : <ArrowRight aria-hidden />} Continuar com {provider.name}
                </Button>
                <Button variant="ghost" size="lg" className="w-full" onClick={handleBack}>Usar outro e-mail</Button>
              </div>
            )}

            {step === "password-fallback" && (
              <div className="flex flex-col gap-4">
                <div>
                  <h2 className="text-3xl font-semibold tracking-tight">Bem-vindo de volta</h2>
                  <p className="mt-2 text-sm text-muted-foreground">{email}</p>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="fallback-password" className="text-sm font-medium">Senha</label>
                  <Input id="fallback-password" type="password" autoComplete="current-password" value={password} onChange={(event) => { setPassword(event.target.value); setLoginFailed(false); }} />
                </div>
                {loginFailed && <p role="alert" className="text-xs text-destructive">Senha incorreta. Tente novamente.</p>}
                {error && <Alert variant="destructive" role="alert">{error}</Alert>}
                <Button size="lg" className="w-full" onClick={() => void signIn()} disabled={isLoading}>
                  {isLoading ? <Loader2 aria-hidden className="animate-spin" /> : <ArrowRight aria-hidden />} Entrar
                </Button>
                <Button variant="ghost" size="lg" className="w-full" onClick={handleBack}>Usar outro e-mail</Button>
              </div>
            )}

            </div>

            {demoAvailable && (
              <div className="mt-5 border-t border-border pt-5">
                <Button type="button" variant="outline" className="w-full" onClick={() => void enterDemo()} disabled={demoLoading}>
                  {demoLoading ? <Loader2 aria-hidden className="animate-spin" /> : <FlaskConical aria-hidden />} Entrar com conta demo
                </Button>
                <p className="mt-2 text-center text-xs text-muted-foreground">Conta de desenvolvimento com dados de demonstração.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
