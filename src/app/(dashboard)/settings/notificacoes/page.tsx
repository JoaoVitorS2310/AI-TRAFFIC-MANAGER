import { WhatsAppPanel } from "@/components/settings/whatsapp-panel";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";

export const metadata = {
  title: "Notificações no WhatsApp",
  description: "Ative, desative e verifique o número para receber avisos no WhatsApp, com confirmação explícita.",
};

export default function NotificacoesPage() {
  return (
    <PageTransition>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Notificações no WhatsApp"
          description="Você escolhe receber avisos e verifica o número antes de qualquer envio."
          breadcrumb={[
            { label: "Painel", href: "/dashboard" },
            { label: "Configurações", href: "/settings" },
            { label: "Notificações" },
          ]}
        />
        <WhatsAppPanel />
      </div>
    </PageTransition>
  );
}
