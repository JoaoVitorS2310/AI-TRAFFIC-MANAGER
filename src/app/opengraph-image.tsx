import { ImageResponse } from "next/og";

export const alt = "AI Traffic Manager — tráfego pago com leitura clara";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#08111f",
          color: "#eef4ff",
          padding: 72,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 6 }}>
            <div style={{ width: 12, height: 26, background: "#35e0d0", borderRadius: 4 }} />
            <div style={{ width: 12, height: 40, background: "#7be0a1", borderRadius: 4 }} />
            <div style={{ width: 12, height: 56, background: "#ffb35c", borderRadius: 4 }} />
          </div>
          <span style={{ fontSize: 28, fontWeight: 600, letterSpacing: -0.5 }}>
            AI Traffic Manager
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, letterSpacing: -3 }}>
            Tráfego pago,
          </div>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, letterSpacing: -3, color: "#35e0d0" }}>
            uma leitura clara
          </div>
          <div style={{ marginTop: 28, fontSize: 30, color: "#9bb0cf" }}>
            Meta Ads, métricas consolidadas e IA que pede aprovação.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "1px solid #22314a",
            paddingTop: 24,
            fontSize: 22,
            color: "#9bb0cf",
          }}
        >
          <span>Goiânia · gestão de campanhas</span>
          <span>aitrafficmanager.com.br</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
