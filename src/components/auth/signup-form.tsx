"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { slugify } from "@/lib/slugify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";

export function SignupForm({ plan, cycle = "monthly" }: { plan?: string; cycle?: "monthly" | "annual" }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const cycleParam = cycle === "annual" ? "&ciclo=anual" : "";
    const destination = plan
      ? `/boas-vindas?plano=${encodeURIComponent(plan)}&etapa=2${cycleParam}`
      : `/boas-vindas?etapa=2${cycleParam}`;
    const result = await authClient.signUp.email({
      name, email, password, callbackURL: destination,
    });
    if (result.error) {
      setError(result.error.message ?? "Não foi possível criar a conta.");
      setLoading(false);
      return;
    }

    // Uma única conta e organização no cadastro; as demais podem ser criadas dentro da plataforma.
    const organizationName = name.trim() || email.split("@")[0];
    const created = await authClient.organization.create({
      name: organizationName,
      slug: `${slugify(organizationName) || "organizacao"}-${Math.random().toString(36).slice(2, 6)}`,
    });
    if (created.data?.id) {
      await authClient.organization.setActive({ organizationId: created.data.id });
    }

    router.replace(destination);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="space-y-1.5">
        <label htmlFor="name" className="text-sm font-medium">Seu nome</label>
        <Input id="name" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="João Vitor" />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="email" className="text-sm font-medium">E-mail</label>
        <Input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@empresa.com" />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="password" className="text-sm font-medium">Senha</label>
        <Input id="password" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo de 8 caracteres" />
      </div>
      {error && <Alert variant="destructive" role="alert">{error}</Alert>}
      <Button type="submit" loading={loading} className="w-full">
        {loading ? "Criando conta..." : "Criar conta"}
      </Button>
    </form>
  );
}
