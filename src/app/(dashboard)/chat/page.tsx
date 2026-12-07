import { StagePlaceholder } from "@/components/layout/stage-placeholder";

export const metadata = { title: "Conversas" };

export default function ChatPage() {
  return (
    <StagePlaceholder
      title="Chat em implementação"
      stage="Etapa 5 de 10 · Comunicação com o cliente"
      description="O histórico de conversas e feedbacks será registrado aqui. A integração com WhatsApp Business virá depois."
    />
  );
}
