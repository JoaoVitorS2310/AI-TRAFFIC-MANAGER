"use client";

/**
 * global-error substitui o layout raiz: precisa trazer seu próprio <html>/<body>
 * e seus estilos inline (globals.css não é aplicado a este documento).
 */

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
    <html lang="pt-BR">
      <body
        style={{
          margin: 0,
          minHeight: "100svh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#f2f6fb",
          color: "#0b1626",
          fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
          padding: 24,
        }}
      >
        <main style={{ maxWidth: 520, textAlign: "center" }}>
          <p
            style={{
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: "#0e7c86",
            }}
          >
            AI Traffic Manager
          </p>
          <h1 style={{ fontSize: 28, margin: "18px 0 8px" }}>
            A aplicação parou de responder
          </h1>
          <p style={{ fontSize: 15, lineHeight: 1.6, color: "#4d6484" }}>
            Tente recarregar. Se nada mudar, aguarde alguns minutos e tente de novo.
          </p>
          {digest && (
            <p style={{ fontSize: 12, color: "#4d6484", marginTop: 12 }}>
              Referência do erro: {digest}
            </p>
          )}
          <button
            type="button"
            onClick={() => retry()}
            style={{
              marginTop: 24,
              border: 0,
              borderRadius: 10,
              background: "#0e7c86",
              color: "#fff",
              fontSize: 15,
              fontWeight: 600,
              padding: "12px 22px",
              cursor: "pointer",
            }}
          >
            Tentar novamente
          </button>
        </main>
      </body>
    </html>
  );
}
