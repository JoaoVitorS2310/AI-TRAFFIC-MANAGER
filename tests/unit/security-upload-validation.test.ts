import { describe, expect, it } from "vitest";
import { allowedVideoKind } from "@/app/api/creatives/upload/route";

function mp4() {
  const buffer = Buffer.alloc(16);
  buffer.subarray(4, 8).write("ftyp", "ascii");
  return buffer;
}

function webm() {
  return Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81]);
}

describe("validação de vídeos enviados", () => {
  it("aceita apenas extensão, MIME e magic bytes coerentes", () => {
    expect(allowedVideoKind({ name: "_video.MP4", type: "video/mp4", buffer: mp4() })?.mime).toBe("video/mp4");
    expect(allowedVideoKind({ name: "a.webm", type: "video/webm", buffer: webm() })?.mime).toBe("video/webm");
  });

  it("rejeita extensão ou MIME falsificados", () => {
    expect(allowedVideoKind({ name: "virus.exe", type: "video/mp4", buffer: mp4() })).toBeNull();
    expect(allowedVideoKind({ name: "a.mp4", type: "text/html", buffer: mp4() })).toBeNull();
    expect(allowedVideoKind({ name: "a.mp4", type: "video/mp4", buffer: Buffer.from("<html>") })).toBeNull();
    expect(allowedVideoKind({ name: "a.webm", type: "video/webm", buffer: mp4() })).toBeNull();
  });
});
