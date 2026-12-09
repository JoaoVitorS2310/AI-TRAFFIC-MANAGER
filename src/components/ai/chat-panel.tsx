"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  ArrowUpRight,
  Bot,
  Check,
  Copy,
  Images,
  MessageCircle,
  MessageSquarePlus,
  MousePointerClick,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  User,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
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
  {
    icon: MessageCircle,
    title: "Qualidade dos leads",
    prompt: "Estou recebendo muitos leads, mas poucas pessoas respondem no WhatsApp.",
  },
  {
    icon: Target,
    title: "Melhor campanha",
    prompt: "Qual campanha tem o melhor custo por lead?",
  },
  {
    icon: Wallet,
    title: "Onde cortar investimento",
    prompt: "Onde estou investindo mais do que deveria?",
  },
  {
    icon: MousePointerClick,
    title: "CTR e cliques",
    prompt: "Como está o CTR das minhas campanhas?",
  },
  {
    icon: Images,
    title: "Criativos",
    prompt: "Qual criativo tem o melhor custo por lead?",
  },
  {
    icon: ShieldCheck,
    title: "Aprovação",
    prompt: "A IA altera minhas campanhas sozinha?",
  },
];

function timeLabel(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

function relativeDay(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "hoje";
  if (days === 1) return "ontem";
  if (days < 7) return `há ${days} dias`;
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" }).format(new Date(iso));
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Área de transferência bloqueada pelo navegador: nada é prometido.
    }
  }

  return (
    <button
      type="button"
      onClick={() => void copy()}
      aria-label={copied ? "Resposta copiada" : "Copiar resposta"}
      className="flex w-fit items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
    >
      {copied ? <Check aria-hidden className="size-3 text-success" /> : <Copy aria-hidden className="size-3" />}
      {copied ? "Copiado" : "Copiar"}
    </button>
  );
}

function TypingIndicator() {
  return (
    <div className="flex items-end gap-3" role="status" aria-label="A IA está analisando as métricas">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <Bot aria-hidden className="size-4" />
      </span>
      <div className="flex items-center gap-3 rounded-lg rounded-bl-sm bg-muted px-4 py-3">
        <span className="flex items-center gap-1" aria-hidden>
          <span className="atm-typing-dot size-1.5 rounded-full bg-muted-foreground" />
          <span className="atm-typing-dot size-1.5 rounded-full bg-muted-foreground" />
          <span className="atm-typing-dot size-1.5 rounded-full bg-muted-foreground" />
        </span>
        <span className="text-sm text-muted-foreground">Analisando métricas...</span>
      </div>
    </div>
  );
}

function MessageBubble({ message, mounted }: { message: Message; mounted: boolean }) {
  const isUser = message.role === "USER";
  return (
    <div className={cn("flex gap-3", isUser && "flex-row-reverse")}>
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full",
          isUser ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground",
        )}
      >
        {isUser ? <User aria-hidden className="size-4" /> : <Bot aria-hidden className="size-4" />}
      </span>
      <div className={cn("flex min-w-0 max-w-[85%] flex-col gap-1.5", isUser && "items-end")}>
        <div className={cn("flex items-center gap-2 text-xs", isUser && "flex-row-reverse")}>
          <span className="font-medium text-foreground">{isUser ? "Você" : "Assistente"}</span>
          {mounted && <span className="tabular-nums text-muted-foreground">{timeLabel(message.createdAt)}</span>}
        </div>
        <div
          className={cn(
            "atm-bubble-in whitespace-pre-wrap rounded-lg px-4 py-3 text-sm leading-relaxed",
            isUser
              ? "rounded-br-sm bg-primary text-primary-foreground"
              : "rounded-bl-sm bg-muted text-foreground",
          )}
        >
          {message.content}
        </div>
        {!isUser && <CopyButton text={message.content} />}
      </div>
    </div>
  );
}

export function ChatPanel({ insight }: { insight?: ChatInsight | null }) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [mode, setMode] = useState<string | null>(null);
  const [source, setSource] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const insightStarted = useRef(false);

  const loadConversations = useCallback(async () => {
    const response = await fetch("/api/ai/chat");
    if (response.ok) setConversations((await response.json()).conversations);
  }, []);

  useEffect(() => {
    setMounted(true);
    void loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollTo({ top: list.scrollHeight, behavior: reduced ? "auto" : "smooth" });
  }, [messages, loading, loadingHistory]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 160)}px`;
  }, [input]);

  useEffect(() => {
    if (!insight || insightStarted.current) return;
    insightStarted.current = true;
    const question = `Analise este insight comigo: "${insight.title}". ${insight.description} O que isso significa para o meu negócio e o que devo fazer agora?`;
    void send(question);
    // A análise vem de outro registro; dispara uma única vez por conversa.
  }, [insight]);

  async function selectConversation(id: string) {
    if (id === activeId && messages.length > 0) return;
    setActiveId(id);
    setError(null);
    setLoadingHistory(true);
    const response = await fetch(`/api/ai/chat?conversationId=${id}`);
    if (response.ok) setMessages((await response.json()).conversation.messages);
    setLoadingHistory(false);
  }

  async function send(text: string) {
    const message = text.trim();
    if (!message || loading) return;
    setError(null);
    setInput("");

    const localId = `local-user-${Date.now()}`;
    const now = new Date().toISOString();
    setMessages((current) => [...current, { id: localId, role: "USER", content: message, createdAt: now }]);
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
      setMessages((current) => [
        ...current,
        {
          id: `local-assistant-${Date.now()}`,
          role: "ASSISTANT",
          content: payload.answer,
          createdAt: new Date().toISOString(),
        },
      ]);
      await loadConversations();
    } catch (cause) {
      // Remove a mensagem otimista para que tentar de novo não duplique o texto.
      setMessages((current) => current.filter((item) => item.id !== localId));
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

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void send(input);
    }
  }

  function startNewConversation() {
    setActiveId(null);
    setMessages([]);
    setMode(null);
    setSource(null);
    setError(null);
    setInput("");
    textareaRef.current?.focus();
  }

  const modeLabel =
    mode === "rules" ? "Regras locais" : mode === "llm" ? "Gemini grátis" : "Assistente";
  const isEmpty = messages.length === 0 && !loading && !loadingHistory;

  return (
    <div className="flex flex-col gap-6">
      {error && <Alert variant="destructive" role="alert">{error}</Alert>}

      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <Card className="order-2 flex max-h-64 flex-col p-3 lg:order-1 lg:max-h-[640px]">
          <div className="flex items-center justify-between px-2 py-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Conversas {conversations.length > 0 && <span className="tabular-nums">· {conversations.length}</span>}
            </p>
            <Button variant="ghost" size="icon" onClick={startNewConversation} aria-label="Nova conversa">
              <MessageSquarePlus aria-hidden />
            </Button>
          </div>
          <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto">
            {conversations.length === 0 && (
              <li className="px-2 py-4 text-sm text-muted-foreground">Nenhuma conversa ainda.</li>
            )}
            {conversations.map((conversation) => {
              const active = activeId === conversation.id;
              return (
                <li key={conversation.id}>
                  <button
                    onClick={() => void selectConversation(conversation.id)}
                    aria-current={active ? "true" : undefined}
                    className={cn(
                      "group relative w-full rounded-sm py-2 pl-4 pr-3 text-left transition-colors hover:bg-accent",
                      active ? "bg-accent" : "",
                    )}
                    title={conversation.title}
                  >
                    {active && (
                      <span aria-hidden className="atm-history-bar absolute left-1 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-primary" />
                    )}
                    <span className="block truncate text-sm font-medium">{conversation.title}</span>
                    {mounted && (
                      <span className="mt-0.5 block text-xs text-muted-foreground">{relativeDay(conversation.updatedAt)}</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card className="order-1 flex h-[640px] flex-col overflow-hidden lg:order-2">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3">
            <div className="flex items-center gap-2">
              <span className="relative flex size-2" aria-hidden>
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60" />
                <span className="relative inline-flex size-2 rounded-full bg-success" />
              </span>
              <p className="text-sm font-medium">Assistente de tráfego</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {source === "demo" && <Badge variant="warning">DEMONSTRAÇÃO</Badge>}
              <Badge variant="outline">{modeLabel}</Badge>
            </div>
          </header>

          <div ref={listRef} className="relative min-h-0 flex-1 overflow-y-auto p-5" aria-live="polite">
            <div aria-hidden className="pointer-events-none sticky top-0 z-10 -mx-5 -mt-5 h-6 bg-gradient-to-b from-card to-transparent" />
            {insight && (
              <div className="atm-state-in mb-5 flex items-start gap-3 rounded-lg border border-primary/25 bg-primary-soft px-4 py-3 text-sm">
                <Sparkles aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
                <div className="min-w-0">
                  <p className="font-medium">Conversando sobre: {insight.title}</p>
                  {insight.campaignName && (
                    <p className="mt-0.5 text-xs text-muted-foreground">Campanha {insight.campaignName}</p>
                  )}
                </div>
              </div>
            )}

            {isEmpty && (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <Bot aria-hidden className="size-6" />
                </span>
                <p className="mt-4 font-semibold">Como posso ajudar?</p>
                <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                  Escolha uma sugestão ou escreva sua dúvida sobre os resultados.
                </p>
                <div className="mt-6 grid w-full max-w-lg gap-2 sm:grid-cols-3">
                  {suggestions.map((suggestion) => (
                    <button
                      key={suggestion.title}
                      onClick={() => void send(suggestion.prompt)}
                      className="atm-suggestion group flex flex-col items-start gap-2 rounded-lg border border-border bg-card p-4 text-left hover:border-primary/40"
                    >
                      <span className="flex size-8 items-center justify-center rounded-sm bg-primary-soft text-primary">
                        <suggestion.icon aria-hidden className="size-4" />
                      </span>
                      <span className="flex items-center gap-1 text-sm font-medium">
                        {suggestion.title}
                        <ArrowUpRight aria-hidden className="size-3 opacity-0 transition-opacity group-hover:opacity-100" />
                      </span>
                      <span className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                        {suggestion.prompt}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {loadingHistory && (
              <div className="space-y-4" aria-label="Carregando conversa">
                <div className="flex gap-3">
                  <Skeleton className="size-8 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-16 w-3/4" />
                  </div>
                </div>
                <div className="flex flex-row-reverse gap-3">
                  <Skeleton className="size-8 rounded-full" />
                  <Skeleton className="h-12 w-1/2" />
                </div>
                <div className="flex gap-3">
                  <Skeleton className="size-8 rounded-full" />
                  <Skeleton className="h-20 w-2/3" />
                </div>
              </div>
            )}

            {!loadingHistory && messages.length > 0 && (
              <div className="space-y-5">
                {messages.map((message) => (
                  <MessageBubble key={message.id} message={message} mounted={mounted} />
                ))}
              </div>
            )}

            {loading && <div className="mt-5"><TypingIndicator /></div>}
          </div>

          <form onSubmit={handleSubmit} className="border-t border-border p-4">
            <div className="rounded-lg border border-input bg-card shadow-sm transition-shadow focus-within:border-ring focus-within:ring-2 focus-within:ring-ring">
              <Textarea
                ref={textareaRef}
                value={input}
                maxLength={2000}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Descreva a situação dos seus leads..."
                rows={2}
                aria-label="Mensagem para a IA"
                className="min-h-14 resize-none border-0 bg-transparent shadow-none focus-visible:ring-0"
              />
              <div className="flex items-center justify-between gap-3 px-3 pb-2 text-xs text-muted-foreground">
                <span>Enter envia · Shift+Enter quebra linha</span>
                <div className="flex items-center gap-3">
                  {input.length > 0 && <span className="tabular-nums">{input.length}/2000</span>}
                  <Button
                    type="submit"
                    size="sm"
                    disabled={loading || !input.trim()}
                    aria-label="Enviar mensagem"
                    className="h-8 px-3"
                  >
                    <Send aria-hidden />
                  </Button>
                </div>
              </div>
            </div>
          </form>
        </Card>
      </div>

      <p className="text-xs text-muted-foreground">
        {mode === "rules"
          ? "Gemini grátis sem chave configurada: as respostas usam regras sobre as métricas. Configure GEMINI_API_KEY para ativar o modelo gratuito."
          : "Gemini grátis (nível Free) com validação das evidências. O assistente é especializado em Meta Ads, CPL, CTR, CPC, CPM, criativos e segmentação."}{" "}
        Nenhuma alteração em campanha é executada pelo chat.
      </p>
    </div>
  );
}
