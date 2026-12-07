import nodemailer from "nodemailer";
import { getServerEnv } from "@/lib/env";

type Mail = {
  to: string;
  subject: string;
  text: string;
};

/**
 * SMTP é necessário em produção. Em desenvolvimento, sem SMTP configurado,
 * o link é impresso no console — nunca em uma resposta HTTP.
 */
export async function sendMail({ to, subject, text }: Mail): Promise<void> {
  const env = getServerEnv();

  if (!env.SMTP_HOST || !env.EMAIL_FROM) {
    const allowFallback = env.NODE_ENV !== "production" || env.DEV_MAIL_FALLBACK === "true";
    if (!allowFallback) {
      throw new Error("SMTP_HOST e EMAIL_FROM são obrigatórios em produção");
    }
    console.warn(`[DEV MAIL] Para: ${to}\nAssunto: ${subject}\n${text}`);
    return;
  }

  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: Number(env.SMTP_PORT),
    secure: Number(env.SMTP_PORT) === 465,
    auth: env.SMTP_USER
      ? { user: env.SMTP_USER, pass: env.SMTP_PASS }
      : undefined,
  });

  await transporter.sendMail({
    from: env.EMAIL_FROM,
    to,
    subject,
    text,
  });
}
