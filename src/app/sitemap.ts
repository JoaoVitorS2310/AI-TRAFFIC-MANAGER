import type { MetadataRoute } from "next";

/** Configure NEXT_PUBLIC_SITE_URL no deploy (sem barra final). */
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://aitrafficmanager.com.br";
const lastModified = "2026-12-10";

/** Apenas rotas públicas: nada do painel autenticado entra no sitemap. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: siteUrl, lastModified, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/login`, lastModified, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/cadastro`, lastModified, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}/recuperar-senha`, lastModified, changeFrequency: "yearly", priority: 0.2 },
    { url: `${siteUrl}/ajuda/meta-ads`, lastModified, changeFrequency: "monthly", priority: 0.5 },
  ];
}
