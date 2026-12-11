import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { getServerEnv } from "@/lib/env";
import { writeAudit } from "@/server/api/guards";
import { prisma } from "@/server/db/prisma";
import { friendlyErrorMessage } from "@/server/ai/resilience";
import { graphPost } from "@/server/integrations/meta/client";

const CODE_TTL_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;

export function whatsappCloudConfig() {
  const env = getServerEnv();
  return {
    accessToken: env.WHATSAPP_CLOUD_ACCESS_TOKEN,
    phoneNumberId: env.WHATSAPP_PHONE_NUMBER_ID,
    templateName: env.WHATSAPP_VERIFY_TEMPLATE_NAME,
  };
}

export function isWhatsAppConfigured() {
  const config = whatsappCloudConfig();
  return Boolean(config.accessToken && config.phoneNumberId && config.templateName);
}

/** Aceita E.164 (+55...) ou 10/11 dígitos com DDD; normaliza para +55. */
export function normalizeBrazilianPhone(raw: string): string | null {
  const cleaned = raw.trim().replace(/[\s().-]/g, "");
  const digits = cleaned.startsWith("+") ? cleaned.slice(1) : cleaned;
  if (!/^\d+$/.test(digits)) return null;

  const validSubscriber = (value: string) => /^[1-9]\d\d{8,9}$/.test(value);

  if (digits.startsWith("55")) {
    if (digits.length !== 12 && digits.length !== 13) return null;
    return validSubscriber(digits.slice(2)) ? `+${digits}` : null;
  }
  return validSubscriber(digits) ? `+55${digits}` : null;
}

function maskPhone(phone: string) {
  return `${phone.slice(0, 3)}***${phone.slice(-2)}`;
}

function codeHash(organizationId: string, phone: string, code: string) {
  return createHmac("sha256", getServerEnv().BETTER_AUTH_SECRET)
    .update(`${organizationId}:${phone}:${code}`)
    .digest("hex");
}

function hashMatches(expected: string | null, organizationId: string, phone: string, code: string) {
  if (!expected) return false;
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(codeHash(organizationId, phone, code), "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

async function sendVerificationCode(phone: string, code: string) {
  const config = whatsappCloudConfig();
  await graphPost<{ messages?: Array<{ id?: string }> }>(
    `/${config.phoneNumberId}/messages`,
    config.accessToken,
    {
      messaging_product: "whatsapp",
      to: phone,
      type: "template",
      template: JSON.stringify({
        name: config.templateName,
        language: { code: "pt_BR" },
        components: [{ type: "body", parameters: [{ type: "text", text: code }] }],
      }),
    },
  );
}

export async function getWhatsAppPreference(organizationId: string) {
  const preference = await prisma.whatsAppOptIn.findUnique({ where: { organizationId } });
  const status = preference?.status ?? "NONE";
  return {
    // Nunca serializar phone completo nem verificationCodeHash: são dados sensíveis.
    phoneMasked: preference ? maskPhone(preference.phone) : null,
    status,
    sendingEnabled: isWhatsAppConfigured() && status === "VERIFIED",
  };
}

type ActionResult = { status: number; body: Record<string, unknown> };

export async function handleWhatsAppAction(input: {
  organizationId: string;
  userId: string;
  action: "opt-in" | "opt-out" | "verify";
  phone?: string;
  code?: string;
}): Promise<ActionResult> {
  const { organizationId, userId, action } = input;
  const configured = isWhatsAppConfigured();

  if (action === "opt-in") {
    if (!input.phone) return { status: 400, body: { error: "Informe o telefone" } };
    const phone = normalizeBrazilianPhone(input.phone);
    if (!phone) return { status: 400, body: { error: "Telefone brasileiro inválido" } };

    const preference = await prisma.whatsAppOptIn.upsert({
      where: { organizationId },
      create: { organizationId, phone, status: "PENDING_VERIFICATION" },
      update: {
        phone,
        status: "PENDING_VERIFICATION",
        verificationCodeHash: null,
        verificationSentAt: null,
        verificationExpiresAt: null,
        verificationAttempts: 0,
      },
    });

    await writeAudit({
      organizationId,
      actorUserId: userId,
      action: "WHATSAPP_OPT_IN",
      entityType: "WhatsAppOptIn",
      entityId: preference.id,
      after: { status: "PENDING_VERIFICATION", phone: maskPhone(phone), sendingAttempted: false },
    });

    return {
      status: 200,
      body: {
        status: "PENDING_VERIFICATION",
        sendingEnabled: false,
        note: configured
          ? "Número salvo. Solicite um código para verificar; nenhuma mensagem foi enviada nesta solicitação."
          : "Número salvo. Envio só começa após configuração e verificação.",
      },
    };
  }

  if (action === "opt-out") {
    const existing = await prisma.whatsAppOptIn.findUnique({ where: { organizationId } });
    const phone = input.phone ? normalizeBrazilianPhone(input.phone) : existing?.phone ?? null;
    if (!phone) return { status: 400, body: { error: "Informe o telefone" } };

    const preference = await prisma.whatsAppOptIn.upsert({
      where: { organizationId },
      create: { organizationId, phone, status: "OPTED_OUT" },
      update: {
        phone,
        status: "OPTED_OUT",
        verificationCodeHash: null,
        verificationSentAt: null,
        verificationExpiresAt: null,
        verificationAttempts: 0,
      },
    });

    await writeAudit({
      organizationId,
      actorUserId: userId,
      action: "WHATSAPP_OPT_OUT",
      entityType: "WhatsAppOptIn",
      entityId: preference.id,
      after: { status: "OPTED_OUT", phone: maskPhone(phone) },
    });

    return {
      status: 200,
      body: { status: "OPTED_OUT", sendingEnabled: false, note: "Número removido da lista de envio." },
    };
  }

  // verify
  const preference = await prisma.whatsAppOptIn.findUnique({ where: { organizationId } });
  if (!preference) return { status: 404, body: { error: "Nenhum número salvo para verificação" } };
  if (preference.status === "OPTED_OUT") {
    return { status: 409, body: { error: "O número foi cancelado. Faça opt-in novamente." } };
  }
  if (!configured) {
    return {
      status: 403,
      body: { error: "Verificação indisponível: WhatsApp Cloud não configurado.", blocked: true },
    };
  }

  if (!input.code) {
    if (
      preference.verificationSentAt &&
      Date.now() - preference.verificationSentAt.getTime() < RESEND_COOLDOWN_MS
    ) {
      return {
        status: 200,
        body: { status: preference.status, sendingEnabled: false, note: "Código já enviado. Aguarde antes de pedir outro." },
      };
    }

    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
    try {
      await sendVerificationCode(preference.phone, code);
    } catch (cause) {
      return {
        status: 502,
        body: { error: friendlyErrorMessage(cause, "Não foi possível enviar o código agora. Tente novamente em instantes.") },
      };
    }

    await prisma.whatsAppOptIn.update({
      where: { organizationId },
      data: {
        status: "PENDING_VERIFICATION",
        verificationCodeHash: codeHash(organizationId, preference.phone, code),
        verificationSentAt: new Date(),
        verificationExpiresAt: new Date(Date.now() + CODE_TTL_MS),
        verificationAttempts: 0,
      },
    });
    await writeAudit({
      organizationId,
      actorUserId: userId,
      action: "WHATSAPP_VERIFICATION_CODE_SENT",
      entityType: "WhatsAppOptIn",
      entityId: preference.id,
      after: { phone: maskPhone(preference.phone), channel: "whatsapp-cloud", sent: true },
    });

    return {
      status: 200,
      body: { status: "PENDING_VERIFICATION", sendingEnabled: false, note: "Código de verificação enviado via WhatsApp." },
    };
  }

  const code = input.code.trim();
  if (!/^\d{6}$/.test(code)) {
    return { status: 400, body: { error: "Código inválido" } };
  }
  if (!preference.verificationCodeHash || !preference.verificationExpiresAt || preference.verificationExpiresAt.getTime() <= Date.now()) {
    return { status: 400, body: { error: "Código inválido ou expirado. Solicite um novo." } };
  }
  if (preference.verificationAttempts >= MAX_ATTEMPTS) {
    return { status: 429, body: { error: "Muitas tentativas. Solicite um novo código." } };
  }

  if (!hashMatches(preference.verificationCodeHash, organizationId, preference.phone, code)) {
    await prisma.whatsAppOptIn.update({
      where: { organizationId },
      data: { verificationAttempts: { increment: 1 } },
    });
    return { status: 400, body: { error: "Código inválido ou expirado." } };
  }

  await prisma.$transaction([
    prisma.whatsAppOptIn.update({
      where: { organizationId },
      data: {
        status: "VERIFIED",
        verificationCodeHash: null,
        verificationSentAt: null,
        verificationExpiresAt: null,
        verificationAttempts: 0,
      },
    }),
    prisma.auditLog.create({
      data: {
        organizationId,
        actorUserId: userId,
        action: "WHATSAPP_VERIFIED",
        entityType: "WhatsAppOptIn",
        entityId: preference.id,
        afterJson: { status: "VERIFIED", phone: maskPhone(preference.phone) } as never,
        success: true,
      },
    }),
  ]);

  return {
    status: 200,
    body: { status: "VERIFIED", sendingEnabled: true, note: "Número verificado. Envios respeitam as regras da Meta." },
  };
}
