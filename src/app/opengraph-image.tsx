import { ImageResponse } from "next/og";

export const alt = "Shark Flow — tráfego pago com leitura clara";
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
          background: "linear-gradient(145deg, #041a33 0%, #062b4c 55%, #033b5c 100%)",
          color: "#eaf7ff",
          padding: 72,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              display: "flex",
              width: 56,
              height: 56,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 16,
              background: "linear-gradient(135deg, #0b63d6, #00a6c7)",
              fontSize: 26,
              fontWeight: 700,
            }}
          >
            SF
          </div>
          <span style={{ fontSize: 30, fontWeight: 600, letterSpacing: -0.5 }}>
            Shark Flow
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, letterSpacing: -3 }}>
            Tráfego pago,
          </div>
          <div
            style={{
              fontSize: 76,
              fontWeight: 700,
              lineHeight: 1.05,
              letterSpacing: -3,
              color: "#38bdf8",
            }}
          >
            uma leitura clara
          </div>
          <div style={{ marginTop: 28, fontSize: 30, color: "#8fb3d6" }}>
            Meta Ads, métricas consolidadas e IA que pede aprovação.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "1px solid #1c3b59",
            paddingTop: 24,
            fontSize: 22,
            color: "#8fb3d6",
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
