import type { MetadataRoute } from "next";

/** Configure NEXT_PUBLIC_SITE_URL no deploy para gerar a URL canônica correta. */
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://aitrafficmanager.com.br";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/login", "/cadastro", "/ajuda/"],
        disallow: [
          "/api/",
          "/dashboard",
          "/central",
          "/analytics",
          "/ai",
          "/chat/",
          "/optimizations",
          "/reports",
          "/settings",
          "/boas-vindas",
          "/convite/",
          "/pagamento",
          "/regularizar",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
