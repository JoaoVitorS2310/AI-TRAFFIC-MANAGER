import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AI Traffic Manager — tráfego pago com leitura clara",
    short_name: "AI Traffic Manager",
    description:
      "Gestão de campanhas Meta Ads, métricas consolidadas e diagnósticos de IA para operações de tráfego pago em Goiânia.",
    lang: "pt-BR",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f2f6fb",
    theme_color: "#0e7c86",
    categories: ["business", "productivity", "finance"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png", purpose: "maskable" },
    ],
  };
}
