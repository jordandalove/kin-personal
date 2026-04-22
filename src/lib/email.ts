import { Resend } from "resend";
import nodemailer, { type Transporter } from "nodemailer";

const FROM_DEFAULT = "Kin <onboarding@resend.dev>";

/**
 * Sender resolution priority:
 *   1. Resend (RESEND_API_KEY set)
 *   2. SMTP (SMTP_HOST + SMTP_USER + SMTP_PASS set) — e.g., Gmail app password
 *   3. Dev fallback: log to server console
 *
 * Cached so we don't rebuild the transporter on every call.
 */

let _resend: Resend | null | undefined;
let _smtp: Transporter | null | undefined;

function getResend(): Resend | null {
  if (_resend !== undefined) return _resend;
  const key = process.env.RESEND_API_KEY;
  _resend = key ? new Resend(key) : null;
  return _resend;
}

function getSmtp(): Transporter | null {
  if (_smtp !== undefined) return _smtp;
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) {
    _smtp = null;
    return null;
  }
  const port = Number(process.env.SMTP_PORT ?? "587");
  _smtp = nodemailer.createTransport({
    host,
    port,
    // Port 465 is implicit TLS; 587 uses STARTTLS which nodemailer negotiates
    // when `secure: false`.
    secure: port === 465,
    auth: { user, pass },
  });
  return _smtp;
}

export async function sendEmail(opts: {
  to: string;
  subject: string;
  text: string;
  html?: string;
}): Promise<{ ok: boolean; devOnly?: boolean; error?: string }> {
  const from = process.env.EMAIL_FROM ?? FROM_DEFAULT;

  const resend = getResend();
  if (resend) {
    try {
      const result = await resend.emails.send({
        from,
        to: opts.to,
        subject: opts.subject,
        text: opts.text,
        html: opts.html,
      });
      if (result.error) return { ok: false, error: result.error.message };
      return { ok: true };
    } catch (e) {
      return {
        ok: false,
        error: e instanceof Error ? e.message : "Resend send failed",
      };
    }
  }

  const smtp = getSmtp();
  if (smtp) {
    try {
      await smtp.sendMail({
        from,
        to: opts.to,
        subject: opts.subject,
        text: opts.text,
        html: opts.html,
      });
      return { ok: true };
    } catch (e) {
      return {
        ok: false,
        error: e instanceof Error ? e.message : "SMTP send failed",
      };
    }
  }

  // Dev fallback — log to server console so OTP flow is testable without
  // signing up for a provider. Never wire this up in production.
  console.log(
    `[email:dev] to=${opts.to} subject=${opts.subject}\n${opts.text}`
  );
  return { ok: true, devOnly: true };
}
