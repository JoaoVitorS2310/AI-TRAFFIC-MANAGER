"use client";

import { useId, useState, type FormEvent } from "react";
import { ExternalLink, Search, ShieldCheck } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { requestJson } from "@/components/lib/client-api";

type Result = { text: string; mode: string | null };

export function CreativeResearch() {
  const segmentId = useId();
  const materialId = useId();
  const [segment, setSegment] = useState("");
  const [material, setMaterial] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function analyze(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!material.trim() || loading) return;
    setLoading(true);
    setError(null);
    setResult(null);

    const response = await requestJson("/api/campaign-builder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "references",
        segment: segment.trim(),
        material: material.trim(),
      }),
    });

    if (!response.ok) {
      setError(response.error ?? "Não foi possível analisar as referências.");
    } else {
      const text = typeof response.data.text === "string" ? response.data.text : "";
      const mode = typeof response.data.mode === "string" ? response.data.mode : null;
      setResult({ text, mode });
    }
    setLoading(false);
  }

  return (
    <div className="flex flex-col gap-6">
      <Alert variant="warning" role="alert" title="Limites da pesquisa">
        <p>
          Analisamos <strong>padrões gerais</strong> de comunicação — como tema, formato e chamada para ação.
          <strong> Nunca copiamos o criativo de um concorrente.</strong>
        </p>
        <p className="mt-2">
          A Biblioteca de Anúncios automática depende de acesso e permissões da Meta e
          <strong> não está ativa sem credenciais</strong>. Você pode consultar a biblioteca por conta própria e colar aqui o que encontrou.
        </p>
      </Alert>

      {error && <Alert variant="destructive" role="alert">{error}</Alert>}

      <Card className="atm-surface overflow-hidden">
        <CardHeader>
          <CardTitle>Cole suas referências</CardTitle>
          <CardDescription>
            Descreva o nicho e cole textos ou anotações dos anúncios que você encontrou.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(event) => void analyze(event)} className="flex flex-col gap-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <div className="flex w-full flex-col gap-2 sm:max-w-sm">
                <Label htmlFor={segmentId}>Nicho ou público (opcional)</Label>
                <Input
                  id={segmentId}
                  value={segment}
                  onChange={(event) => setSegment(event.target.value)}
                  placeholder="Ex.: clínicas em Goiânia"
                  maxLength={160}
                />
              </div>
              <Button asChild variant="outline" type="button">
                <a href="https://www.facebook.com/ads/library/" target="_blank" rel="noopener noreferrer">
                  Abrir Biblioteca de Anúncios <ExternalLink aria-hidden />
                </a>
              </Button>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor={materialId}>O que você encontrou</Label>
              <Textarea
                id={materialId}
                value={material}
                onChange={(event) => setMaterial(event.target.value)}
                placeholder="Cole descrições, textos e observações dos anúncios. Sem links privados ou dados de outras pessoas."
                className="min-h-40"
                maxLength={6000}
                required
              />
              <p className="text-xs text-muted-foreground">
                Use apenas materiais que você pode compartilhar. Esta é uma leitura de padrões, não uma cópia.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={!material.trim() || loading}>
                {!loading && <Search aria-hidden />}
                Analisar padrões gerais
              </Button>
              <span className="text-xs text-muted-foreground">Nada é publicado aqui.</span>
            </div>
          </form>
        </CardContent>
      </Card>

      {result && (
        <Card className="atm-surface overflow-hidden">
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
            <CardTitle>Leitura das referências</CardTitle>
            {result.mode && <Badge variant="outline">{result.mode}</Badge>}
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="whitespace-pre-wrap rounded-xl bg-muted p-5 text-sm leading-relaxed">
              {result.text || "A análise não retornou texto para mostrar."}
            </div>
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck aria-hidden className="size-4 text-primary" />
              Anúncio ativo na biblioteca não é prova de venda ou resultado. A leitura separa padrões observados de números comprovados.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
