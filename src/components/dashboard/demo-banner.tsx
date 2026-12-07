import { FlaskConical } from "lucide-react";

export function DemoBanner() {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
      <FlaskConical className="mt-0.5 size-4 shrink-0 text-warning" />
      <p>
        <strong className="font-semibold">Dados de DEMONSTRAÇÃO.</strong> Os números abaixo são
        fictícios, gerados apenas para mostrar o layout do painel. Eles não representam resultados
        reais da sua conta e não foram lidos da Meta Ads.
      </p>
    </div>
  );
}
