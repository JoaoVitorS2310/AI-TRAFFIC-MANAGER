import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Shark Flow — tráfego pago com leitura clara",
    short_name: "Shark Flow",
    description:
      "Gestão de campanhas Meta Ads, métricas consolidadas e diagnósticos de IA com aprovação humana.",
    lang: "pt-BR",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#eaf5ff",
    theme_color: "#0b63d6",
    categories: ["business", "productivity", "finance"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png", purpose: "maskable" },
    ],
  };
}
