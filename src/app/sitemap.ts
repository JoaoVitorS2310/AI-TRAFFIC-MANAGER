import type { MetadataRoute } from "next";

/** Configure NEXT_PUBLIC_SITE_URL no deploy (sem barra final). */
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://aitrafficmanager.com.br";
const lastModified = "2026-12-11";

type Entry = {
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
};

/** Apenas rotas públicas: nada do painel autenticado entra no sitemap. */
const entries: Entry[] = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/home", changeFrequency: "monthly", priority: 0.8 },
  { path: "/servicos", changeFrequency: "monthly", priority: 0.8 },
  { path: "/sobre", changeFrequency: "monthly", priority: 0.6 },
  { path: "/contato", changeFrequency: "yearly", priority: 0.4 },
  { path: "/blog", changeFrequency: "monthly", priority: 0.6 },
  { path: "/blog/cpl", changeFrequency: "yearly", priority: 0.4 },
  { path: "/blog/ctr", changeFrequency: "yearly", priority: 0.4 },
  { path: "/blog/aprovacao-humana", changeFrequency: "yearly", priority: 0.4 },
  { path: "/login", changeFrequency: "monthly", priority: 0.6 },
  { path: "/cadastro", changeFrequency: "monthly", priority: 0.8 },
  { path: "/recuperar-senha", changeFrequency: "yearly", priority: 0.2 },
  { path: "/ajuda/meta-ads", changeFrequency: "monthly", priority: 0.5 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return entries.map((entry) => ({
    url: `${siteUrl}${entry.path}`,
    lastModified,
    changeFrequency: entry.changeFrequency,
    priority: entry.priority,
  }));
}
