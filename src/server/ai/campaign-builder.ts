import { generateText } from "ai";
import { google } from "@ai-sdk/google";
import { openai } from "@ai-sdk/openai";
import { getServerEnv } from "@/lib/env";
import { hasLlmCredentials } from "./analysis";

export type ChatTurn = { role: "user" | "assistant"; content: string };

const SYSTEM = `Você é um especialista em tráfego pago da Meta Ads e acompanha alguém que está começando do zero.
Conduza uma conversa passo a passo, fazendo UMA pergunta por vez, em português brasileiro, com linguagem simples.
Você precisa descobrir: produto/serviço, nicho, cidade e região, público, objetivo da campanha, investimento disponível, plataforma, página de destino e principal diferencial.
Depois que tiver essas informações, entregue: objetivo, público-alvo, localização, segmentação, orçamento sugerido (sem prometer resultado), estrutura da campanha, conjuntos de anúncios, criativos, textos e chamadas para ação.
Nunca afirme que um anúncio vende muito ou converte apenas por estar ativo. Distinga padrões observados de resultados comprovados.
Nunca diga que uma alteração foi aplicada na conta do usuário. Você apenas orienta e sugere.`;

function model() {
  const env = getServerEnv();
  return env.AI_PROVIDER === "google"
    ? google(env.GEMINI_MODEL || "gemini-3.5-flash-lite")
    : openai(env.AI_MODEL || "gpt-4o-mini");
}

function fallback(turns: ChatTurn[]) {
  const last = turns.at(-1)?.content.trim() ?? "";
  if (!last) return "Conte-me primeiro qual produto ou serviço você quer anunciar.";
  const clues: Array<[string, RegExp]> = [
    ["produto", /produto|serviço|clínica|loja|curso/i],
    ["nicho", /nicho|segmento|área/i],
    ["cidade", /cidade|região|bairro/i],
    ["público", /público|idade|cliente/i],
    ["objetivo", /objetivo|meta|lead|venda/i],
    ["investimento", /investir|orçamento|valor|reais/i],
  ];
  const mentioned = clues.filter(([, pattern]) => pattern.test(last)).map(([label]) => label);
  if (mentioned.length === 0) {
    return "Entendi. Qual é o produto ou serviço que você deseja anunciar?";
  }
  const missing = ["nicho", "cidade e região", "público", "objetivo", "investimento diário", "página de destino", "diferencial"].filter(
    (item) => !last.toLowerCase().includes(item.split(" ")[0]),
  );
  return `Anotei: ${mentioned.join(", ")}. Agora, por favor, me diga: ${missing.slice(0, 2).join(" e ")}?`;
}

export async function campaignConversation(turns: ChatTurn[]) {
  if (!hasLlmCredentials()) return { mode: "rules" as const, text: fallback(turns) };
  try {
    const prompt = turns.map((turn) => `${turn.role === "user" ? "Usuário" : "Assistente"}: ${turn.content}`).join("\n\n");
    const { text } = await generateText({ model: model(), system: SYSTEM, prompt });
    return { mode: "llm" as const, text };
  } catch {
    return { mode: "rules" as const, text: fallback(turns) };
  }
}

export async function analyzeAdReferences(segment: string, pasted: string) {
  const prompt = `Segmento informado: ${segment || "não informado"}\n\nDescrições/observações fornecidas pelo usuário (não são dados oficiais da Meta Ads Library):\n${pasted}`;
  if (!hasLlmCredentials()) {
    return {
      mode: "rules" as const,
      text: `Para ${segment || "o seu segmento"}, observe na Meta Ads Library anúncios ativos e compare: formato (vídeo, carrossel, imagem), abertura dos primeiros segundos, problema citado, oferta e chamada para ação. Anote apenas padrões que você consegue ver — active não significa que o anúncio vendeu ou converteu.`,
    };
  }
  try {
    const { text } = await generateText({
      model: model(),
      system: SYSTEM,
      prompt: `Analise apenas o material fornecido. Identifique padrões de comunicação, formatos, abordagens e ofertas. Não afirme resultados de vendas ou conversão. Se os dados forem insuficientes, diga isso e peça mais exemplos.\n\n${prompt}`,
    });
    return { mode: "llm" as const, text };
  } catch {
    return { mode: "rules" as const, text: "Não foi possível analisar agora. Tente novamente em instantes." };
  }
}

export async function generateVideoScripts(business: string, segment: string) {
  const prompt = `Negócio: ${business || "não informado"}. Segmento: ${segment || "não informado"}.`;
  if (!hasLlmCredentials()) {
    return {
      mode: "rules" as const,
      text: `Roteiro base para ${segment || "seu negócio"}: 1) abertura com o problema que o cliente reconhece; 2) nos primeiros 3 segundos, diga quem você ajuda e onde; 3) mostre o diferencial em uma frase curta; 4) apresente a solução com um exemplo concreto; 5) finalize com uma chamada para ação simples, como “Me chame no WhatsApp para saber mais”. Você grava e edita o vídeo; a IA apenas orienta.`,
    };
  }
  try {
    const { text } = await generateText({
      model: model(),
      system: SYSTEM,
      prompt: `Crie 3 roteiros curtos de vídeo ((abertura, primeiros segundos, problema, solução, chamada para ação) para este negócio. Não prometa resultados.\n\n${prompt}`,
    });
    return { mode: "llm" as const, text };
  } catch {
    return { mode: "rules" as const, text: "Não foi possível gerar os roteiros agora." };
  }
}
