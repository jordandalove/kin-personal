import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy — Kin",
  description:
    "How Kin collects, uses, and protects your personal and financial information.",
};

const EFFECTIVE_DATE = "April 21, 2026";
const CONTACT_EMAIL = "sjlovedev@gmail.com";

export default function PrivacyPolicyPage() {
  return (
    <>
      <h1>Privacy Policy</h1>
      <p className="legal-meta">Effective {EFFECTIVE_DATE}</p>

      <p>
        This Privacy Policy describes how <strong>Kin</strong> (&ldquo;Kin,&rdquo;
        &ldquo;we,&rdquo; &ldquo;us,&rdquo; or &ldquo;our&rdquo;) collects, uses,
        stores, and shares information when you use the Kin web application and
        related services (the &ldquo;Service&rdquo;). We built Kin to help
        individuals and families track spending, set budgets, and stay on the
        same page about money. We treat your data with the same care we&rsquo;d
        want for our own.
      </p>

      <h2>1. Information We Collect</h2>

      <h3>1.1 Information you give us directly</h3>
      <ul>
        <li>
          <strong>Account information:</strong> email address, optional display
          name, and password (stored only as a salted bcrypt hash).
        </li>
        <li>
          <strong>Transaction data:</strong> any income or expenses you enter
          manually, including amount, date, category, description, and notes.
        </li>
        <li>
          <strong>Categories and rules:</strong> custom spending categories,
          icons, colors, and auto-categorization rules you create.
        </li>
        <li>
          <strong>Budgets and goals:</strong> monthly or weekly budget amounts
          per category and your savings target.
        </li>
        <li>
          <strong>Settings:</strong> pay cycle, week-start day, theme
          preference, and two-factor authentication status.
        </li>
      </ul>

      <h3>1.2 Information collected automatically</h3>
      <ul>
        <li>
          <strong>Authentication cookies:</strong> a signed session token (JWT)
          used to keep you logged in.
        </li>
        <li>
          <strong>Preference cookies:</strong> your selected light/dark theme
          and demo-mode return session.
        </li>
        <li>
          <strong>Server logs:</strong> standard request metadata (IP address,
          user agent, timestamps) retained by our hosting provider for
          operational and security purposes.
        </li>
      </ul>

      <h3>1.3 Information from connected services</h3>
      <ul>
        <li>
          <strong>Plaid:</strong> when you connect a bank account through
          Plaid, we receive transaction history (amount, date, merchant name,
          Plaid&rsquo;s category), masked account information (institution
          name, account name, last-four digits), and an access token used to
          fetch future updates. <strong>We never see or store your bank
          username or password</strong> — Plaid handles authentication
          directly with your financial institution.
        </li>
        <li>
          <strong>Email-inbound notifications:</strong> if you opt in to email
          forwarding, we receive copies of bank notification emails you (or
          your email provider) forward to your unique Kin address. We extract
          the transaction amount and merchant name; we retain the raw email
          body to support troubleshooting and your &ldquo;Recent emails&rdquo;
          review queue.
        </li>
      </ul>

      <h2>2. How We Use Your Information</h2>
      <ul>
        <li>To provide and operate the Service (display your budgets, run
          analytics, sync transactions, send sign-in codes).</li>
        <li>To run our auto-categorization, prediction, and pace-projection
          features against your own transaction history.</li>
        <li>To authenticate you and maintain the security of your account
          (including delivery of two-factor codes via email).</li>
        <li>To respond to your support inquiries.</li>
        <li>To detect, prevent, and respond to fraud, abuse, or technical
          issues.</li>
      </ul>
      <p>
        <strong>We do not sell your data.</strong> We do not run advertising
        on Kin. We do not share your transaction history with third parties
        for marketing.
      </p>

      <h2>3. Third-Party Services</h2>
      <p>
        Kin relies on a small number of vendors to operate. Each receives only
        the data necessary to provide its specific function.
      </p>
      <ul>
        <li>
          <strong>Plaid Inc.</strong> — bank account aggregation. Plaid&rsquo;s
          handling of your information is governed by{" "}
          <a
            href="https://plaid.com/legal/#end-user-privacy-policy"
            target="_blank"
            rel="noreferrer noopener"
          >
            Plaid&rsquo;s End User Privacy Policy
          </a>
          .
        </li>
        <li>
          <strong>Vercel Inc.</strong> — application hosting and edge delivery.
        </li>
        <li>
          <strong>Neon Inc.</strong> — managed PostgreSQL database where your
          encrypted data is stored.
        </li>
        <li>
          <strong>Resend Inc.</strong> or your configured SMTP provider (e.g.,
          Google for Gmail SMTP) — outbound email delivery for sign-in codes.
        </li>
        <li>
          <strong>CloudMailin / Postmark / equivalent</strong> (if configured)
          — inbound email parsing for the email-instant-notifications feature.
        </li>
      </ul>

      <h2>4. Data Security</h2>
      <ul>
        <li>Passwords are stored only as bcrypt hashes (cost factor 12).</li>
        <li>Plaid access tokens are encrypted at rest with AES-256-GCM
          before being written to the database.</li>
        <li>All traffic between your device and Kin is encrypted via HTTPS.</li>
        <li>Session cookies are <code>HttpOnly</code>, <code>SameSite=Lax</code>,
          and marked <code>Secure</code> in production.</li>
        <li>Optional two-factor authentication via email one-time codes can
          be enabled in Settings.</li>
      </ul>
      <p>
        No system is perfectly secure. We commit to following industry
        standard practices and to notifying affected users promptly in the
        event of a data breach involving personal information.
      </p>

      <h2>5. Cookies</h2>
      <p>Kin uses a small number of strictly necessary cookies:</p>
      <ul>
        <li><code>authjs.session-token</code> — signed session JWT for
          authentication.</li>
        <li><code>kin-theme</code> — your light/dark mode preference.</li>
        <li><code>kin-return-session</code> — short-lived cookie used by demo
          mode to return you to your real account.</li>
        <li><code>kin-otp-pending</code> — short-lived cookie used during
          two-factor sign-in.</li>
      </ul>
      <p>
        We do not use third-party advertising or analytics cookies.
      </p>

      <h2>6. Your Rights and Choices</h2>
      <ul>
        <li>
          <strong>Access:</strong> all of the data we have about you is
          visible inside the Service — your transactions, categories, budgets,
          settings, linked accounts, and email parse attempts.
        </li>
        <li>
          <strong>Correct:</strong> you can edit any transaction, category,
          rule, or setting at any time.
        </li>
        <li>
          <strong>Disconnect:</strong> you can disconnect a linked bank in
          Settings → Connected accounts. Doing so revokes the access token at
          Plaid and removes the link from our database. Already-imported
          transactions remain (you may delete them individually).
        </li>
        <li>
          <strong>Delete:</strong> you can email us at{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> to request
          full account deletion. We will delete your account and all
          associated data within 30 days.
        </li>
        <li>
          <strong>Export:</strong> contact us to request a JSON export of your
          transaction and budget history.
        </li>
      </ul>
      <p>
        Residents of California (CCPA), the EEA/UK (GDPR), and other
        jurisdictions with applicable privacy law have additional rights —
        including the right to opt out of any &ldquo;sale&rdquo; or
        &ldquo;sharing&rdquo; of personal information. Kin does not engage in
        either, but you may exercise these rights via the contact address
        below.
      </p>

      <h2>7. Data Retention</h2>
      <p>
        We retain your account data for as long as your account is active. If
        you delete your account, we delete your transactions, categories,
        budgets, scheduled items, rules, linked accounts, and email parse
        attempts within 30 days. Server logs may persist longer for security
        and operational purposes.
      </p>

      <h2>8. Children&rsquo;s Privacy</h2>
      <p>
        Kin is not directed to children under 13. We do not knowingly collect
        personal information from anyone under 13. If you believe a child has
        provided us with personal information, please contact us so we can
        remove it.
      </p>

      <h2>9. Changes to This Policy</h2>
      <p>
        We may update this Privacy Policy from time to time. Material changes
        will be communicated via email to your registered address and noted
        with a new effective date at the top of this page. Continued use of
        the Service after the effective date constitutes acceptance of the
        updated policy.
      </p>

      <h2>10. Contact</h2>
      <p>
        Questions, requests, or concerns about this policy? Email us at{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. We&rsquo;ll
        respond within a reasonable timeframe.
      </p>
    </>
  );
}
