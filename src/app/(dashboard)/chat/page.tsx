import { requireTenant } from "@/server/auth/tenant";
import { ChatPanel } from "@/components/ai/chat-panel";

export const metadata = { title: "Conversas" };

export default async function ChatPage() {
  await requireTenant();
  return <ChatPanel />;
}
