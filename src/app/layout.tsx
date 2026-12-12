import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Inter } from "next/font/google";
import "./globals.css";

/**
 * Fonte self-hosted pelo next/font: nenhuma requisição ao Google no navegador.
 * A variável é aplicada no <html> e consumida por --font-body em globals.css.
 */
const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

/** URL canônica: configure NEXT_PUBLIC_SITE_URL no deploy (sem barra final). */
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://aitrafficmanager.com.br";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Shark Flow — tráfego pago com leitura clara",
    template: "%s | Shark Flow",
  },
  description:
    "Gestão inteligente de tráfego pago: campanhas Meta Ads, métricas consolidadas e diagnósticos de IA com aprovação humana.",
  applicationName: "Shark Flow",
  keywords: [
    "tráfego pago",
    "Meta Ads",
    "Goiânia",
    "gestão de campanhas",
    "IA para marketing",
    "clínicas",
  ],
  authors: [{ name: "Shark Flow" }],
  creator: "Shark Flow",
  alternates: { canonical: "/" },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "Shark Flow",
    url: "/",
    title: "Shark Flow — tráfego pago com leitura clara",
    description:
      "Invista, entenda e decida com evidência. Campanhas Meta Ads, métricas consolidadas e IA que propõe — nunca muda nada sem sua aprovação.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Shark Flow — tráfego pago com leitura clara",
    description:
      "Campanhas Meta Ads, métricas consolidadas e diagnósticos de IA com aprovação humana.",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eaf5ff" },
    { media: "(prefers-color-scheme: dark)", color: "#041424" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  /**
   * Tema sem script inline: o cookie (espelho do localStorage) aplica a escolha
   * salva já no first paint; sem cookie, o CSS segue prefers-color-scheme.
   */
  const saved = (await cookies()).get("atm-theme")?.value;
  const theme = saved === "dark" || saved === "light" || saved === "midnight" ? saved : null;

  return (
    <html
      lang="pt-BR"
      className={`${inter.variable}${theme === "light" ? "" : " dark"}`}
      data-theme={theme ?? undefined}
      suppressHydrationWarning
      data-scroll-behavior="smooth"
    >
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
