import { MessageSquare } from "lucide-react";
import { requireTenant } from "@/server/auth/tenant";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";
import { Badge } from "@/components/ui/badge";
import { ChatPanel } from "@/components/ai/chat-panel";

export const metadata = { title: "Conversas" };

export default async function ChatPage() {
  await requireTenant();
  return (
    <PageTransition>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Conversas"
          description="Conte o que está acontecendo e a IA cruza essa informação com as métricas disponíveis."
          breadcrumb={[{ label: "Painel" }, { label: "Inteligência" }, { label: "Conversas" }]}
          badge={<Badge variant="outline"><MessageSquare aria-hidden className="size-3" /> Histórico salvo</Badge>}
        />
        <ChatPanel />
      </div>
    </PageTransition>
  );
}
