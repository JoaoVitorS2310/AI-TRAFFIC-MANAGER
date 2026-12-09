import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "AI Traffic Manager",
    template: "%s | AI Traffic Manager",
  },
  description:
    "Plataforma de gestão inteligente de tráfego pago com análise de campanhas e recomendações por IA.",
};

// Aplica o tema antes da pintura para evitar flash de tema claro.
const themeScript = `
try {
  var saved = localStorage.getItem('atm-theme');
  var dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  if (dark) document.documentElement.classList.add('dark');
} catch (e) {}
`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning data-scroll-behavior="smooth">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
