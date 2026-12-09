"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Bot, ExternalLink, Film, Loader2, MessageCircle, Search, Send, Sparkles, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Alert } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

type Turn = { role: "user" | "assistant"; content: string };
type Tab = "conversation" | "references" | "scripts" | "upload";

const tabs: { key: Tab; label: string; icon: typeof Bot }[] = [
  { key: "conversation", label: "Criar com IA", icon: MessageCircle },
  { key: "references", label: "Pesquisar criativos", icon: Search },
  { key: "scripts", label: "Roteiros de vídeo", icon: Film },
  { key: "upload", label: "Enviar vídeo", icon: Upload },
];

export function CentralView({ beginner }: { beginner: boolean }) {
  const [tab, setTab] = useState<Tab>("conversation");
  const [turns, setTurns] = useState<Turn[]>([
    { role: "assistant", content: "Vamos criar sua primeira campanha juntos. Qual produto ou serviço você quer anunciar?" },
  ]);
  const [message, setMessage] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [segment, setSegment] = useState("");
  const [material, setMaterial] = useState("");
  const [business, setBusiness] = useState("");
  const [result, setResult] = useState<{ text: string; mode: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploadUrl, setUploadUrl] = useState<string | null>(null);

  async function callApi(body: Record<string, unknown>) {
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/campaign-builder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Não foi possível concluir.");
      setResult({ text: payload.text, mode: payload.mode });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível concluir.");
    } finally {
      setLoading(false);
    }
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    const text = message.trim();
    if (!text || chatLoading) return;
    const next = [...turns, { role: "user" as const, content: text }];
    setTurns(next);
    setMessage("");
    setChatLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/campaign-builder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "chat", turns: next }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Não foi possível responder.");
      setTurns([...next, { role: "assistant", content: payload.text }]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível responder.");
    } finally {
      setChatLoading(false);
    }
  }

  async function upload(event: FormEvent) {
    event.preventDefault();
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const body = new FormData();
      body.set("video", file);
      const response = await fetch("/api/creatives/upload", { method: "POST", body });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Não foi possível enviar o vídeo.");
      setUploadUrl(payload.url);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível enviar o vídeo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {beginner && (
        <div className="ctrl-card flex flex-wrap items-center justify-between gap-3 border-primary/30 bg-primary-soft p-5">
          <div>
            <p className="font-semibold">Comece por aqui</p>
            <p className="mt-1 text-sm text-muted-foreground">Este ambiente foi feito para quem está criando a primeira campanha.</p>
          </div>
          <Badge variant="primary">Iniciante</Badge>
        </div>
      )}

      <div className="flex max-w-full gap-1 overflow-x-auto rounded-full border border-border bg-muted p-1" role="tablist" aria-label="Etapas da central de campanhas">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            onClick={() => { setTab(item.key); setResult(null); }}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm transition-transform hover:-translate-y-px",
              tab === item.key ? "bg-card text-foreground shadow-sm" : "text-muted-foreground",
            )}
          >
            <item.icon aria-hidden className="size-4" /> {item.label}
          </button>
        ))}
      </div>

      {error && <Alert variant="destructive" role="alert">{error}</Alert>}

      {tab === "conversation" && (
        <Card className="atm-surface">
          <CardHeader>
            <CardTitle>Converse com a IA para montar sua campanha</CardTitle>
            <p className="text-sm text-muted-foreground">Uma pergunta por vez. Ao final, você recebe a estrutura completa da campanha.</p>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex max-h-[420px] flex-col gap-3 overflow-y-auto rounded-xl bg-muted p-4">
              {turns.map((turn, index) => (
                <div key={index} className={cn("flex gap-2", turn.role === "user" && "flex-row-reverse")}>
                  <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full", turn.role === "user" ? "bg-primary text-primary-foreground" : "bg-primary-soft text-primary")}>
                    {turn.role === "user" ? <Sparkles aria-hidden className="size-3.5" /> : <Bot aria-hidden className="size-3.5" />}
                  </span>
                  <p className="max-w-[85%] whitespace-pre-wrap rounded-xl bg-card px-4 py-2 text-sm leading-relaxed">{turn.content}</p>
                </div>
              ))}
              {chatLoading && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 aria-hidden className="size-4 animate-spin" /> Pensando...</p>}
            </div>
            <form onSubmit={send} className="flex gap-2">
              <Input value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Escreva sua resposta..." maxLength={2000} aria-label="Mensagem para a IA" />
              <Button type="submit" disabled={!message.trim() || chatLoading} aria-label="Enviar">
                <Send aria-hidden className="size-4" />
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {tab === "references" && (
        <Card className="atm-surface">
          <CardHeader>
            <CardTitle>Pesquisar criativos do seu nicho</CardTitle>
            <p className="text-sm text-muted-foreground">
              A Meta Ads Library exige login e aceita apenas consultas dentro da plataforma. Cole aqui o que você encontrou para a IA analisar — não simulamos acesso automático.
            </p>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
              <Input value={segment} onChange={(event) => setSegment(event.target.value)} placeholder="Seu nicho (ex.: clínicas em Goiânia)" className="max-w-sm" />
              <Button asChild variant="outline">
                <a href="https://www.facebook.com/ads/library/" target="_blank" rel="noopener noreferrer">Abrir Meta Ads Library <ExternalLink aria-hidden className="size-4" /></a>
              </Button>
            </div>
            <Textarea value={material} onChange={(event) => setMaterial(event.target.value)} placeholder="Cole descrições, textos e observações dos anúncios que você encontrou" className="min-h-32" maxLength={6000} />
            <Button onClick={() => void callApi({ action: "references", segment, material })} disabled={loading || !material.trim()}>
              {loading ? <Loader2 aria-hidden className="animate-spin" /> : <Search aria-hidden className="size-4" />} Analisar padrões
            </Button>
            {result && <div className="whitespace-pre-wrap rounded-xl bg-muted p-4 text-sm leading-relaxed">{result.text}</div>}
            <p className="text-xs text-muted-foreground">Anúncio ativo na biblioteca não é prova de vendas ou conversão. A análise distingue padrões observados de resultados comprovados.</p>
          </CardContent>
        </Card>
      )}

      {tab === "scripts" && (
        <Card className="atm-surface">
          <CardHeader>
            <CardTitle>Roteiros de vídeo para o seu negócio</CardTitle>
            <p className="text-sm text-muted-foreground">Você grava e edita; a IA só sugere a estrutura e as falas.</p>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
              <Input value={business} onChange={(event) => setBusiness(event.target.value)} placeholder="Seu negócio" className="max-w-sm" />
              <Input value={segment} onChange={(event) => setSegment(event.target.value)} placeholder="Segmento" className="max-w-sm" />
            </div>
            <Button onClick={() => void callApi({ action: "scripts", business, segment })} disabled={loading}>
              {loading ? <Loader2 aria-hidden className="animate-spin" /> : <Film aria-hidden className="size-4" />} Criar roteiros
            </Button>
            {result && <div className="whitespace-pre-wrap rounded-xl bg-muted p-4 text-sm leading-relaxed">{result.text}</div>}
          </CardContent>
        </Card>
      )}

      {tab === "upload" && (
        <Card className="atm-surface">
          <CardHeader>
            <CardTitle>Seu criativo está pronto? Envie seu vídeo aqui.</CardTitle>
            <p className="text-sm text-muted-foreground">Vídeos até 25 MB. O arquivo fica salvo e pode ser usado depois na criação da campanha. A IA não edita vídeos.</p>
          </CardHeader>
          <CardContent>
            <form onSubmit={upload} className="flex flex-col gap-4">
              <Input type="file" accept="video/*" onChange={(event) => setFile(event.target.files?.[0] ?? null)} aria-label="Vídeo" />
              <Button type="submit" disabled={!file || loading}>
                {loading ? <Loader2 aria-hidden className="animate-spin" /> : <Upload aria-hidden className="size-4" />} Enviar vídeo
              </Button>
            </form>
            {uploadUrl && (
              <div className="mt-4 rounded-xl bg-muted p-4 text-sm">
                Vídeo enviado. <Link href={uploadUrl} target="_blank" className="text-primary underline underline-offset-4">Abrir arquivo</Link>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
