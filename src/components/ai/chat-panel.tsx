"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Bot, Loader2, MessageSquarePlus, Send, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Conversation = { id: string; title: string; updatedAt: string };
type Message = { id: string; role: "USER" | "ASSISTANT" | "SYSTEM"; content: string; createdAt: string };

export type ChatInsight = {
  id: string;
  title: string;
  description: string;
  evidence: Record<string, unknown>;
  recommendation: string;
  campaignName: string | null;
};

const suggestions = [
  "Estou recebendo muitos leads, mas poucas pessoas respondem no WhatsApp.",
  "Qual campanha tem o melhor custo por lead?",
  "Onde estou investindo mais do que deveria?",
];

export function ChatPanel({ insight }: { insight?: ChatInsight | null }) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<string | null>(null);
  const [source, setSource] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const insightStarted = useRef(false);

  const loadConversations = useCallback(async () => {
    const response = await fetch("/api/ai/chat");
    if (response.ok) setConversations((await response.json()).conversations);
  }, []);

  useEffect(() => { void loadConversations(); }, [loadConversations]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages, loading]);

  useEffect(() => {
    if (!insight || insightStarted.current) return;
    insightStarted.current = true;
    const question = `Analise este insight comigo: "${insight.title}". ${insight.description} O que isso significa para o meu negócio e o que devo fazer agora?`;
    void send(question);
    // A análise vem de outro registro; dispara uma única vez por conversa.
  }, [insight]);

  async function selectConversation(id: string) {
    setActiveId(id);
    setLoading(true);
    const response = await fetch(`/api/ai/chat?conversationId=${id}`);
    if (response.ok) setMessages((await response.json()).conversation.messages);
    setLoading(false);
  }

  async function send(text: string) {
    const message = text.trim();
    if (!message || loading) return;
    setError(null);
    setInput("");
    setLoading(true);
    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeId ?? undefined,
          insightId: insight?.id,
          message,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Falha ao enviar mensagem");
      setActiveId(payload.conversationId);
      setMode(payload.mode);
      setSource(payload.source);
      const now = new Date().toISOString();
      setMessages((current) => [
        ...current,
        { id: `local-user-${now}`, role: "USER", content: message, createdAt: now },
        { id: `local-assistant-${now}`, role: "ASSISTANT", content: payload.answer, createdAt: now },
      ]);
      await loadConversations();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível enviar a mensagem.");
      setInput(message);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void send(input);
  }

  return (
    <div className="flex flex-col gap-6">
      {source === "demo" && (
        <Alert variant="warning" title="DEMONSTRAÇÃO">
          As respostas usam dados fictícios, não da sua conta Meta.
        </Alert>
      )}
      {error && <Alert variant="destructive" role="alert">{error}</Alert>}
      {insight && (
        <Alert variant="info" title={`Insight em contexto: ${insight.title}`}>
          {insight.campaignName ? `Campanha: ${insight.campaignName}. ` : ""}
          {insight.description}
        </Alert>
      )}

      <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
        <Card className="flex max-h-[620px] flex-col p-3">
          <div className="flex items-center justify-between px-2 py-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Histórico</p>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => { setActiveId(null); setMessages([]); setMode(null); setSource(null); }}
              aria-label="Nova conversa"
            >
              <MessageSquarePlus aria-hidden />
            </Button>
          </div>
          <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto">
            {conversations.length === 0 && <li className="px-2 py-4 text-sm text-muted-foreground">Nenhuma conversa ainda.</li>}
            {conversations.map((conversation) => (
              <li key={conversation.id}>
                <button
                  onClick={() => void selectConversation(conversation.id)}
                  className={cn(
                    "w-full truncate rounded-sm px-3 py-2 text-left text-sm transition-colors hover:bg-accent",
                    activeId === conversation.id && "bg-accent font-medium",
                  )}
                  title={conversation.title}
                >
                  {conversation.title}
                </button>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="flex h-[620px] flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
            {messages.length === 0 && !loading && (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <Bot aria-hidden className="size-6" />
                </span>
                <p className="mt-4 font-semibold">Como posso ajudar?</p>
                <p className="mt-1 max-w-sm text-sm text-muted-foreground">Escolha uma sugestão ou escreva sua dúvida sobre os resultados.</p>
                <div className="mt-6 flex w-full max-w-lg flex-col gap-2">
                  {suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      onClick={() => void send(suggestion)}
                      className="rounded-sm border border-border bg-card px-4 py-3 text-left text-sm text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((message) => (
              <div key={message.id} className={cn("flex gap-3", message.role === "USER" && "flex-row-reverse")}>
                <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full", message.role === "USER" ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground")}>
                  {message.role === "USER" ? <User aria-hidden className="size-4" /> : <Bot aria-hidden className="size-4" />}
                </span>
                <div className={cn("atm-state-in max-w-[85%] whitespace-pre-wrap rounded-lg px-4 py-3 text-sm leading-relaxed", message.role === "USER" ? "bg-primary text-primary-foreground" : "bg-muted")}>
                  {message.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-3 text-sm text-muted-foreground" role="status">
                <span className="flex size-8 items-center justify-center rounded-full bg-accent"><Bot aria-hidden className="size-4" /></span>
                <Loader2 aria-hidden className="size-4 animate-spin" /> Analisando métricas...
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={handleSubmit} className="flex gap-3 border-t border-border p-4">
            <Textarea value={input} onChange={(e) => setInput(e.target.value)} placeholder="Descreva a situação dos seus leads..." rows={2} aria-label="Mensagem para a IA" />
            <Button type="submit" disabled={loading || !input.trim()} className="self-end" aria-label="Enviar mensagem">
              <Send aria-hidden />
            </Button>
          </form>
        </Card>
      </div>

      <p className="text-xs text-muted-foreground">
        {mode === "rules"
          ? "Modo determinístico: sem credencial de modelo, as respostas usam regras sobre as métricas."
          : "Respostas geradas por modelo de linguagem com validação de evidências."}
        {" "}Nenhuma alteração em campanha é executada pelo chat.
      </p>
    </div>
  );
}
