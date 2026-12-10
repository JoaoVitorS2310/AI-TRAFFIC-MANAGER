import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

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
          background: "#08111f",
          borderRadius: 40,
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-end", gap: 10 }}>
          <div style={{ width: 18, height: 44, background: "#35e0d0", borderRadius: 6 }} />
          <div style={{ width: 18, height: 72, background: "#7be0a1", borderRadius: 6 }} />
          <div style={{ width: 18, height: 100, background: "#ffb35c", borderRadius: 6 }} />
        </div>
      </div>
    ),
    { ...size },
  );
}
