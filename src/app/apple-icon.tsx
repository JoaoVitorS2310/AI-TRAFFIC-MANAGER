import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Ícone iOS: oceano profundo com a letra S em gradiente de água. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(145deg, #0b63d6 0%, #041a33 100%)",
          borderRadius: 40,
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 108,
            fontWeight: 700,
            color: "#eaf7ff",
            letterSpacing: -6,
          }}
        >
          SF
        </div>
        <div
          style={{
            position: "absolute",
            bottom: 26,
            width: 72,
            height: 5,
            borderRadius: 999,
            background: "#38bdf8",
          }}
        />
      </div>
    ),
    { ...size },
  );
}
