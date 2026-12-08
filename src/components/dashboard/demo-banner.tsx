import { FlaskConical } from "lucide-react";
import { Alert } from "@/components/ui/alert";

export function DemoBanner() {
  return (
    <Alert variant="warning" title="Dados de DEMONSTRAÇÃO" role="status">
      Os números abaixo são fictícios, gerados apenas para mostrar o painel. Eles não representam
      resultados reais da sua conta e não foram lidos da Meta Ads.
    </Alert>
  );
}
