import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function DashboardNotFound() {
  return (
    <div className="mx-auto max-w-xl py-10">
      <EmptyState
        icon={Compass}
        title="Seção não encontrada"
        description="Este endereço não existe no painel. Volte à visão geral para escolher uma área disponível."
        action={
          <Button asChild>
            <Link href="/dashboard">Ir para a visão geral</Link>
          </Button>
        }
      />
    </div>
  );
}
