"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Bot, Loader2, MessageSquarePlus, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Conversation = { id: string; title: string; updatedAt: string };
type Message = { id: string; role: "USER" | "ASSISTANT" | "SYSTEM"; content: string; createdAt: string };

export function ChatPanel() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<string | null>(null);
  const [source, setSource] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadConversations = useCallback(async () => {
    const response = await fetch("/api/ai/chat");
    if (response.ok) {
      const payload = await response.json();
      setConversations(payload.conversations);
    }
  }, []);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  async function selectConversation(id: string) {
    setActiveId(id);
    setLoading(true);
    const response = await fetch(`/api/ai/chat?conversationId=${id}`);
    if (response.ok) {
      const payload = await response.json();
      setMessages(payload.conversation.messages);
    }
    setLoading(false);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const message = input.trim();
    if (!message || loading) return;

    setError(null);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: activeId ?? undefined, message }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Falha ao enviar mensagem");

      setActiveId(payload.conversationId);
      setMode(payload.mode);
      setSource(payload.source);
      setMessages((current) => [
        ...current,
        {
          id: `local-user-${Date.now()}`,
          role: "USER",
          content: message,
          createdAt: new Date().toISOString(),
        },
        {
          id: `local-assistant-${Date.now()}`,
          role: "ASSISTANT",
          content: payload.answer,
          createdAt: new Date().toISOString(),
        },
      ]);
      await loadConversations();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível enviar a mensagem.");
      setInput(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Conversas</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Conte o que está acontecendo com seus leads; a IA cruza com as métricas disponíveis.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => {
            setActiveId(null);
            setMessages([]);
            setMode(null);
            setSource(null);
          }}
        >
          <MessageSquarePlus className="size-4" /> Nova conversa
        </Button>
      </header>

      {source === "demo" && (
        <p className="rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
          <strong>DEMONSTRAÇÃO:</strong> as respostas usam dados fictícios, não da sua conta Meta.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="rounded-xl border border-border bg-card p-3">
          <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Histórico
          </p>
          {conversations.length === 0 ? (
            <p className="px-2 py-4 text-sm text-muted-foreground">Nenhuma conversa ainda.</p>
          ) : (
            <ul className="space-y-1">
              {conversations.map((conversation) => (
                <li key={conversation.id}>
                  <button
                    onClick={() => selectConversation(conversation.id)}
                    className={cn(
                      "w-full truncate rounded-md px-2 py-2 text-left text-sm transition-colors hover:bg-accent",
                      activeId === conversation.id && "bg-accent font-medium",
                    )}
                  >
                    {conversation.title}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <section className="flex min-h-[520px] flex-col rounded-xl border border-border bg-card">
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {messages.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <Bot className="size-8 text-muted-foreground" />
                <p className="mt-4 font-medium">Como posso ajudar?</p>
                <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                  Exemplo: “Estou recebendo muitos leads, mas poucas pessoas respondem no WhatsApp.”
                </p>
              </div>
            )}
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn("flex gap-3", message.role === "USER" && "flex-row-reverse")}
              >
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent">
                  {message.role === "USER" ? <User className="size-4" /> : <Bot className="size-4" />}
                </div>
                <div
                  className={cn(
                    "max-w-[85%] whitespace-pre-wrap rounded-xl px-4 py-3 text-sm leading-relaxed",
                    message.role === "USER" ? "bg-primary text-primary-foreground" : "bg-muted",
                  )}
                >
                  {message.content}
                </div>
              </div>
            ))}
            {loading && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> Analisando métricas...
              </p>
            )}
          </div>

          <form onSubmit={handleSubmit} className="flex gap-3 border-t border-border p-4">
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Descreva a situação dos seus leads..."
              rows={2}
              className="flex-1 resize-none rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <Button type="submit" disabled={loading || !input.trim()} className="self-end">
              Enviar
            </Button>
          </form>
          {error && <p className="px-4 pb-3 text-sm text-destructive">{error}</p>}
        </section>
      </div>

      <p className="pb-4 text-xs text-muted-foreground">
        {mode === "rules"
          ? "Modo determinístico: sem credencial de modelo configurada, as respostas usam regras explícitas sobre as métricas."
          : "As respostas são geradas por modelo de linguagem com restrição de evidências."}
        {mode === "rules" && " Nenhuma alteração em campanha é executada."}
      </p>
    </div>
  );
}
