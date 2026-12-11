"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Film, Info } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function CreativeScript() {
  const [business, setBusiness] = useState("");
  const [segment, setSegment] = useState("");
  const [material, setMaterial] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function generate(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const action = material.trim() ? "references" : "scripts";
      const response = await fetch("/api/campaign-builder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, business: business.trim(), segment: segment.trim(), material: material.trim() }),
      });
      const text = await response.text();
      let payload: { text?: string; error?: string } = {};
      try { payload = text ? (JSON.parse(text) as typeof payload) : {}; } catch { payload = {}; }
      if (!response.ok) throw new Error(payload.error ?? "Não foi possível gerar o roteiro.");
      setResult(payload.text ?? "A IA não retornou um roteiro desta vez.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível gerar o roteiro.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Card className="atm-surface">
        <CardHeader>
          <CardTitle>Conte o que você quer mostrar</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={generate} className="flex flex-col gap-5">
            <div className="space-y-2">
              <Label htmlFor="business">O que você vende ou oferece?</Label>
              <Input
                id="business"
                value={business}
                onChange={(event) => setBusiness(event.target.value)}
                placeholder="Ex.: Clínica de estética em Goiânia"
                maxLength={160}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="segment">Quem você quer alcançar?</Label>
              <Input
                id="segment"
                value={segment}
                onChange={(event) => setSegment(event.target.value)}
                placeholder="Ex.: Mulheres de 30 a 50 anos em Goiânia"
                maxLength={160}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="material">Referências que você viu (opcional)</Label>
              <Textarea
                id="material"
                value={material}
                onChange={(event) => setMaterial(event.target.value)}
                placeholder="Cole o texto ou descreva anúncios que chamou sua atenção. Não vamos copiar: só tiramos padrões gerais."
                maxLength={6000}
                rows={5}
              />
              <p className="text-xs text-muted-foreground">Nunca copiamos criativos de concorrentes. O roteiro é original.</p>
            </div>
            {error && <Alert variant="destructive" role="alert">{error}</Alert>}
            <Button type="submit" loading={loading} className="self-start">
              <Film aria-hidden /> Gerar roteiro
            </Button>
          </form>
        </CardContent>
      </Card>

      {result && (
        <Card className="atm-surface">
          <CardHeader className="flex-row items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <Info aria-hidden className="size-4" />
            </span>
            <CardTitle>Seu roteiro</CardTitle>
          </CardHeader>
          <CardContent className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">{result}</CardContent>
        </Card>
      )}

      <div className="flex flex-wrap gap-3">
        <Button asChild variant="outline">
          <Link href="/campanha/revisar">Voltar à montagem <ArrowRight aria-hidden className="rotate-180" /></Link>
        </Button>
        <Button asChild variant="ghost">
          <Link href="/chat/assistente">Ajustar com a IA <ArrowRight aria-hidden /></Link>
        </Button>
      </div>
    </div>
  );
}
