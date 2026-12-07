import { createHash, createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  createOpaqueState,
  createPkcePair,
  decryptToken,
  encryptToken,
  readSignedPayload,
  signPayload,
  verifyWebhookSignature,
} from "@/server/integrations/meta/crypto";

describe("criptografia e assinaturas da integração Meta", () => {
  it("cifra e descriptografa tokens com nonce por registro", () => {
    const token = "EAABfake-token-with-accents-ção";
    const first = encryptToken(token);
    const second = encryptToken(token);

    expect(first).not.toBe(second);
    expect(decryptToken(first)).toBe(token);
    expect(decryptToken(second)).toBe(token);
  });

  it("rejeita payload cifrado adulterado", () => {
    const encrypted = encryptToken("token");
    const [iv, tag, ciphertext] = encrypted.split(".");
    const tampered = `${iv}.${tag}.${Buffer.from("outro texto").toString("base64")}`;
    expect(() => decryptToken(tampered)).toThrow();
  });

  it("gera PKCE S256 correto", () => {
    const { verifier, challenge } = createPkcePair();
    expect(challenge).toBe(createHash("sha256").update(verifier).digest("base64url"));
    expect(verifier.length).toBeGreaterThan(40);
  });

  it("gera state opaco e assina payload contra adulteração", () => {
    const state = createOpaqueState();
    expect(state.length).toBeGreaterThan(30);

    const signed = signPayload(JSON.stringify({ state, userId: "u1" }));
    expect(readSignedPayload<{ state: string }>(signed)?.state).toBe(state);
    expect(readSignedPayload(signed.slice(0, -2))).toBeNull();
  });

  it("valida assinatura de webhook com HMAC SHA-1", () => {
    const body = '{"entry":[]}';
    const signature = `sha1=${createHmac("sha1", "test-app-secret").update(body).digest("hex")}`;
    expect(verifyWebhookSignature(body, signature, "test-app-secret")).toBe(true);
    expect(verifyWebhookSignature(body, "sha1=invalido", "test-app-secret")).toBe(false);
    expect(verifyWebhookSignature(body, null, "test-app-secret")).toBe(false);
  });
});
