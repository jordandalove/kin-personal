/**
 * Branded HTML email templates for Kin.
 *
 * Design constraints:
 *  - Table-based layout (Outlook and most webmail clients ignore flexbox/grid)
 *  - All CSS inlined via style="" attributes (style blocks get stripped)
 *  - Max width 600px (standard for readability + mobile-friendly)
 *  - Fraunces/Nunito with Georgia/Arial fallbacks (most clients lack the web fonts)
 *  - Logo via /api/email-logo (PNG) — most clients don't render SVG reliably
 *  - Preheader (hidden preview text) set per-template
 *  - Bulletproof CTAs: <a> wrapped in a table cell with padding, not padding on the <a>
 */

export type EmailVariant = "terracotta" | "cream" | "night";

// Brand palette (matches src/app/globals.css)
const C = {
  terracotta: "#C85A3C",
  clay: "#E8A07A",
  sage: "#8BA583",
  cream: "#FBF4E8",
  butter: "#F5E6C8",
  warm: "#F7EBD9",
  ink: "#2A1F18",
  ink40: "rgba(42, 31, 24, 0.4)",
  ink70: "rgba(42, 31, 24, 0.7)",
  border: "rgba(42, 31, 24, 0.1)",
} as const;

const SERIF = "'Fraunces', Georgia, 'Times New Roman', serif";
const SANS =
  "'Nunito', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";

function baseUrl(): string {
  return process.env.AUTH_URL ?? "http://localhost:3000";
}

function logoUrl(variant: EmailVariant = "terracotta"): string {
  return `${baseUrl()}/api/email-logo?variant=${variant}`;
}

export type LayoutOptions = {
  preheader: string;
  headerVariant?: EmailVariant;
  /** Main content HTML (rendered inside the card). */
  body: string;
};

/** Wraps content in the full Kin-branded email shell. */
export function buildEmail(opts: LayoutOptions): string {
  const { preheader, headerVariant = "terracotta", body } = opts;
  const logo = logoUrl(headerVariant);
  const year = new Date().getFullYear();

  return `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <meta name="color-scheme" content="light dark" />
  <meta name="supported-color-schemes" content="light dark" />
  <title>Kin</title>
  <!--[if mso]>
  <style type="text/css">body, table, td, a { font-family: Arial, sans-serif !important; }</style>
  <![endif]-->
</head>
<body style="margin:0;padding:0;background:${C.cream};font-family:${SANS};color:${C.ink};-webkit-font-smoothing:antialiased;">
  <!-- Preheader (shown in inbox preview, hidden once opened) -->
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;height:0;width:0;">
    ${escapeHtml(preheader)}
  </div>

  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:${C.cream};">
    <tr>
      <td align="center" style="padding:32px 16px;">

        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" style="width:100%;max-width:600px;">

          <!-- Logo header -->
          <tr>
            <td align="center" style="padding:0 0 24px 0;">
              <img src="${logo}" width="72" height="72" alt="Kin" style="display:block;border:0;outline:none;text-decoration:none;border-radius:16px;" />
            </td>
          </tr>

          <!-- Card -->
          <tr>
            <td style="background:#ffffff;border-radius:24px;padding:40px 32px;border:1px solid ${C.border};">
              ${body}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding:32px 16px 8px 16px;">
              <p style="margin:0;font-family:${SANS};font-size:12px;line-height:1.6;color:${C.ink40};">
                <a href="${baseUrl()}/privacy" style="color:${C.ink70};text-decoration:none;font-weight:600;">Privacy</a>
                &nbsp;·&nbsp;
                <a href="${baseUrl()}/terms" style="color:${C.ink70};text-decoration:none;font-weight:600;">Terms</a>
              </p>
              <p style="margin:12px 0 0 0;font-family:${SANS};font-size:11px;line-height:1.6;color:${C.ink40};">
                Kin · Money, made for your people.<br />
                © ${year} Kin
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// ----------------------------------------------------------------------------
// Building blocks for email bodies
// ----------------------------------------------------------------------------

export function headline(text: string): string {
  return `<h1 style="margin:0 0 16px 0;font-family:${SERIF};font-weight:500;font-size:28px;line-height:1.2;letter-spacing:-0.02em;color:${C.ink};">${escapeHtml(text)}</h1>`;
}

export function tagline(text: string): string {
  return `<p style="margin:0 0 24px 0;font-family:${SERIF};font-style:italic;font-size:16px;line-height:1.5;color:${C.terracotta};letter-spacing:-0.01em;">${escapeHtml(text)}</p>`;
}

export function paragraph(html: string): string {
  return `<p style="margin:0 0 16px 0;font-family:${SANS};font-size:15px;line-height:1.65;color:${C.ink70};">${html}</p>`;
}

/** Bulletproof CTA button — renders consistently across Outlook/Gmail/Apple Mail. */
export function ctaButton(label: string, href: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0;">
    <tr>
      <td align="center" bgcolor="${C.terracotta}" style="border-radius:999px;background:${C.terracotta};">
        <a href="${href}" target="_blank" rel="noreferrer noopener" style="display:inline-block;padding:14px 32px;font-family:${SANS};font-size:15px;font-weight:700;color:${C.cream};text-decoration:none;border-radius:999px;">
          ${escapeHtml(label)}
        </a>
      </td>
    </tr>
  </table>`;
}

/** A monospace code callout — used for OTP codes. */
export function codeBox(code: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:24px 0;">
    <tr>
      <td align="center" style="background:${C.butter};border-radius:20px;padding:24px 16px;border:1px solid ${C.border};">
        <p style="margin:0 0 4px 0;font-family:${SANS};font-size:10px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:${C.ink40};">Your sign-in code</p>
        <p style="margin:0;font-family:'SF Mono', Menlo, Consolas, monospace;font-size:40px;font-weight:700;letter-spacing:0.24em;color:${C.ink};line-height:1.1;">${escapeHtml(code)}</p>
      </td>
    </tr>
  </table>`;
}

/** Fallback link block for when CTA buttons can't be tapped. */
export function fallbackLink(label: string, href: string): string {
  return `<p style="margin:24px 0 0 0;padding:16px;background:${C.warm};border-radius:12px;font-family:${SANS};font-size:12px;line-height:1.6;color:${C.ink70};">
    ${escapeHtml(label)}<br />
    <a href="${href}" style="color:${C.terracotta};word-break:break-all;text-decoration:none;font-weight:600;">${href}</a>
  </p>`;
}

export function divider(): string {
  return `<div style="height:1px;background:${C.border};margin:24px 0;line-height:1px;font-size:1px;">&nbsp;</div>`;
}

export function mutedNote(text: string): string {
  return `<p style="margin:24px 0 0 0;font-family:${SANS};font-size:12px;line-height:1.6;color:${C.ink40};">${escapeHtml(text)}</p>`;
}

// ----------------------------------------------------------------------------
// Complete template builders
// ----------------------------------------------------------------------------

export function otpEmail(code: string): { subject: string; html: string; text: string } {
  const subject = `Your Kin sign-in code: ${code}`;
  const html = buildEmail({
    preheader: `Your one-time code is ${code}. It expires in 10 minutes.`,
    headerVariant: "night",
    body: [
      headline("Sign in to Kin"),
      paragraph("Use the code below to finish signing in. It expires in 10 minutes."),
      codeBox(code),
      mutedNote(
        "If you didn't try to sign in, you can safely ignore this email — your account stays locked until someone uses the code."
      ),
    ].join("\n"),
  });
  const text = `Your Kin sign-in code is ${code}.\n\nIt expires in 10 minutes. If you didn't try to sign in, you can ignore this email.`;
  return { subject, html, text };
}

export function inviteEmail(params: {
  inviterName: string;
  householdName: string;
  inviteUrl: string;
  expiresInDays: number;
}): { subject: string; html: string; text: string } {
  const { inviterName, householdName, inviteUrl, expiresInDays } = params;
  const subject = `${inviterName} invited you to ${householdName} on Kin`;
  const html = buildEmail({
    preheader: `${inviterName} wants to share their household budget with you.`,
    headerVariant: "terracotta",
    body: [
      headline(`${inviterName} invited you`),
      tagline("Money, made for your people."),
      paragraph(
        `<strong style="color:${C.ink};font-weight:700;">${escapeHtml(inviterName)}</strong> set up a shared household on Kin called <strong style="color:${C.ink};font-weight:700;">${escapeHtml(householdName)}</strong> and wants you in on it.`
      ),
      paragraph(
        "When you join, you'll both see the same transactions, budgets, and upcoming bills. Either of you can log a charge, and both of you see what's left in the weekly budget — right from your phones."
      ),
      ctaButton("Accept the invite", inviteUrl),
      fallbackLink(
        "Button not working? Paste this link into your browser:",
        inviteUrl
      ),
      divider(),
      mutedNote(
        `This invite expires in ${expiresInDays} days. If you weren't expecting it, you can safely ignore this email.`
      ),
    ].join("\n"),
  });
  const text = `${inviterName} invited you to join "${householdName}" on Kin — a shared family budgeting app.\n\nAccept the invite: ${inviteUrl}\n\nThis link expires in ${expiresInDays} days.`;
  return { subject, html, text };
}

// ----------------------------------------------------------------------------

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
