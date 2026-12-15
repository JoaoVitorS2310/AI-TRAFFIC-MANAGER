"use client";

/**
 * global-error substitui o layout raiz: precisa trazer seu próprio <html>/<body>
 * e seus estilos inline (globals.css não é aplicado a este documento).
 * Paleta Cobre & Marfim fixa — esta tela nunca deve parecer outro produto.
 */
const t = {
  bg: "#14110e",
  card: "#1b1712",
  text: "#f4eee3",
  muted: "#beb2a0",
  border: "rgba(244, 238, 227, 0.12)",
  primary: "#e4a373",
  ink: "#1b110a",
};

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const digest =
    error && typeof error === "object" && "digest" in error
      ? String((error as { digest?: unknown }).digest ?? "")
      : null;

  return (
    <html lang="pt-BR" style={{ colorScheme: "dark" }}>
      <body
        style={{
          margin: 0,
          minHeight: "100svh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: t.bg,
          color: t.text,
          fontFamily:
            "Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
          fontSize: 17,
          lineHeight: 1.6,
          padding: 24,
        }}
      >
        <style>{`
          .sf-error a:focus-visible,
          .sf-error button:focus-visible {
            outline: 2px solid ${t.primary};
            outline-offset: 3px;
          }
        `}</style>
        <main
          className="sf-error"
          style={{
            width: "100%",
            maxWidth: 520,
            background: t.card,
            border: `1px solid ${t.border}`,
            borderRadius: 16,
            padding: "36px 28px",
            textAlign: "center",
          }}
        >
          <p style={{ margin: 0, fontSize: 15, color: t.muted }}>Ops</p>
          <h1
            style={{
              margin: "10px 0 8px",
              fontSize: 26,
              lineHeight: 1.25,
              fontWeight: 600,
              letterSpacing: "-0.02em",
            }}
          >
            Não conseguimos abrir o Shark Flow
          </h1>
          <p style={{ margin: 0, fontSize: 17, color: t.muted }}>
            O navegador pode ter guardado uma versão antiga dos arquivos.
            Recarregue a página — seus dados continuam salvos.
          </p>
          {digest && (
            <p style={{ margin: "14px 0 0", fontSize: 15, color: t.muted }}>
              Referência do erro: {digest}
            </p>
          )}
          <div
            style={{
              marginTop: 24,
              display: "flex",
              flexWrap: "wrap",
              gap: 12,
              justifyContent: "center",
            }}
          >
            <button
              type="button"
              onClick={() => {
                if (typeof window !== "undefined") window.location.reload();
                else retry();
              }}
              style={{
                border: 0,
                borderRadius: 999,
                background: t.primary,
                color: t.ink,
                fontSize: 17,
                fontWeight: 600,
                padding: "12px 24px",
                cursor: "pointer",
              }}
            >
              Recarregar página
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- tela de falha: o roteador pode não estar disponível */}
            <a
              href="/"
              style={{
                display: "inline-flex",
                alignItems: "center",
                borderRadius: 999,
                border: `1px solid ${t.border}`,
                color: t.text,
                fontSize: 17,
                textDecoration: "none",
                padding: "12px 24px",
              }}
            >
              Voltar ao início
            </a>
          </div>
          <p style={{ margin: "18px 0 0", fontSize: 15, color: t.muted }}>
            Se acontecer de novo, feche esta aba e abra o link outra vez.
          </p>
        </main>
      </body>
    </html>
  );
}
