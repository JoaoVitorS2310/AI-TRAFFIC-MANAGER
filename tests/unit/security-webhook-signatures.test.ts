import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { safeEqual } from "@/server/billing/asaas";
import { verifyMercadoPagoManifest } from "@/server/billing/mercadopago";
import { verifyPagarmeSignature } from "@/server/billing/pagarme";

const secret = "segredo-de-teste-com-32-caracteres";

describe("verificação de assinatura de webhooks", () => {
  it("compara tokens em tempo constante sem aceitar valores diferentes", () => {
    expect(safeEqual(secret, secret)).toBe(true);
    expect(safeEqual(secret, `${secret}x`)).toBe(false);
    expect(safeEqual(secret, "")).toBe(false);
  });

  it("valida o manifesto assinado do Mercado Pago", () => {
    const ts = "1700000000";
    const requestId = "req-123";
    const dataId = "123456";
    const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`;
    const v1 = createHmac("sha256", secret).update(manifest).digest("hex");

    const valid = verifyMercadoPagoManifest({
      xSignature: `ts=${ts},v1=${v1}`,
      xRequestId: requestId,
      dataId,
      secret,
    });
    expect(valid).toBe(true);

    expect(
      verifyMercadoPagoManifest({
        xSignature: `ts=${ts},v1=${v1}`,
        xRequestId: requestId,
        dataId: "OUTRO-ID",
        secret,
      }),
    ).toBe(false);
    expect(
      verifyMercadoPagoManifest({ xSignature: `ts=${ts}`, xRequestId: requestId, dataId, secret }),
    ).toBe(false);
    expect(
      verifyMercadoPagoManifest({
        xSignature: `ts=${ts},v1=${"0".repeat(64)}`,
        xRequestId: requestId,
        dataId,
        secret,
      }),
    ).toBe(false);
  });

  it("valida o HMAC do corpo bruto do Pagar.me", () => {
    const rawBody = JSON.stringify({ event: "subscription_canceled", id: "sub_1" });
    const signature = createHmac("sha256", secret).update(rawBody).digest("hex");

    expect(verifyPagarmeSignature({ rawBody, signature, secret })).toBe(true);
    expect(
      verifyPagarmeSignature({ rawBody: `${rawBody} `, signature, secret }),
    ).toBe(false);
    expect(verifyPagarmeSignature({ rawBody, signature: null, secret })).toBe(false);
    expect(verifyPagarmeSignature({ rawBody, signature, secret: "outro-segredo" })).toBe(false);
  });
});
