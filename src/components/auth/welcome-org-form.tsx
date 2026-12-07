"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { slugify } from "@/lib/slugify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function WelcomeOrgForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function handleName(value: string) {
    setName(value);
    if (!slugTouched) setSlug(slugify(value));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const result = await authClient.organization.create({
      name,
      slug: `${slugify(slug) || "organizacao"}-${Math.random().toString(36).slice(2, 6)}`,
    });

    if (result.error || !result.data) {
      setError(result.error?.message ?? "Não foi possível criar a organização.");
      setLoading(false);
      return;
    }

    await authClient.organization.setActive({ organizationId: result.data.id });
    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="space-y-1.5">
        <label htmlFor="org-name" className="text-sm font-medium">
          Nome da empresa ou conta
        </label>
        <Input
          id="org-name"
          required
          value={name}
          onChange={(event) => handleName(event.target.value)}
          placeholder="Minha Clínica"
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="org-slug" className="text-sm font-medium">
          Identificador
        </label>
        <Input
          id="org-slug"
          required
          value={slug}
          onChange={(event) => {
            setSlugTouched(true);
            setSlug(event.target.value);
          }}
          placeholder="minha-clinica"
        />
      </div>
      {error && (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={loading} className="w-full">
        {loading ? "Criando..." : "Criar organização e entrar"}
      </Button>
    </form>
  );
}
