import { CreditsPanel } from "@/components/billing/credits-panel";
import { PageHeader } from "@/components/ui/page-header";
import { PageTransition } from "@/components/ui/page-transition";

export const metadata = {
  title: "Créditos",
  description: "Consulte seu saldo, o histórico de movimentações e solicite uma recarga com o valor que você escolher.",
};

export default function CreditosPage() {
  return (
    <PageTransition>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Créditos"
          description="Você define o valor da recarga. Nenhum QR code, preço ou prazo é inventado nesta tela."
          breadcrumb={[
            { label: "Painel", href: "/dashboard" },
            { label: "Criação" },
            { label: "Créditos" },
          ]}
        />
        <CreditsPanel />
      </div>
    </PageTransition>
  );
}
