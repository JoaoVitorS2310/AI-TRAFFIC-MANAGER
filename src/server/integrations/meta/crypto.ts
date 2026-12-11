import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

function encryptionKey() {
  const raw = process.env.TOKEN_ENCRYPTION_KEY;
  if (!raw) throw new Error("TOKEN_ENCRYPTION_KEY não configurada");
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) throw new Error("TOKEN_ENCRYPTION_KEY deve ter 32 bytes em base64");
  return key;
}

/** AES-256-GCM com nonce por registro. Formato: iv.tag.ciphertext (base64). */
export function encryptToken(plaintext: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv.toString("base64"), tag.toString("base64"), encrypted.toString("base64")].join(".");
}

export function decryptToken(payload: string) {
  const [iv, tag, ciphertext] = payload.split(".");
  if (!iv || !tag || !ciphertext) throw new Error("Token cifrado inválido");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(iv, "base64"));
  decipher.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertext, "base64")),
    decipher.final(),
  ]).toString("utf8");
}

export function createPkcePair() {
  const verifier = randomBytes(48).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  return { verifier, challenge };
}

export function createOpaqueState() {
  return randomBytes(32).toString("base64url");
}

function sign(value: string) {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("BETTER_AUTH_SECRET não configurada");
  return createHmac("sha256", secret).update(value).digest("base64url");
}

/** Cookie assinado: impede que o cliente altere organizationId/state/verifier. */
export function signPayload(payload: string) {
  return `${payload}.${sign(payload)}`;
}

export function readSignedPayload<T>(signed: string | undefined): T | null {
  if (!signed) return null;
  const separator = signed.lastIndexOf(".");
  if (separator < 0) return null;
  const payload = signed.slice(0, separator);
  const signature = signed.slice(separator + 1);
  const expected = sign(payload);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(payload) as T;
  } catch {
    return null;
  }
}

/** Meta assina webhooks com HMAC. Preferimos SHA-256; SHA-1 fica só como fallback. */
export function verifyWebhookSignature(rawBody: string, signatureHeader: string | null, secret: string) {
  return verifyWebhookSignatureWith(rawBody, signatureHeader, secret, "sha256")
    || verifyWebhookSignatureWith(rawBody, signatureHeader, secret, "sha1");
}

export function verifyWebhookSignatureWith(
  rawBody: string,
  signatureHeader: string | null,
  secret: string,
  algorithm: "sha1" | "sha256",
) {
  if (!signatureHeader) return false;
  const digest = createHmac(algorithm, secret).update(rawBody).digest("hex");
  const expected = `${algorithm}=${digest}`;
  const a = Buffer.from(signatureHeader);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
