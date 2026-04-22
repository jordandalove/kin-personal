import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service — Kin",
  description:
    "The terms governing your use of Kin, the family-first budgeting app.",
};

const EFFECTIVE_DATE = "April 21, 2026";
const CONTACT_EMAIL = "sjlovedev@gmail.com";

export default function TermsPage() {
  return (
    <>
      <h1>Terms of Service</h1>
      <p className="legal-meta">Effective {EFFECTIVE_DATE}</p>

      <p>
        These Terms of Service (&ldquo;Terms&rdquo;) govern your access to and
        use of the <strong>Kin</strong> web application and related services
        (the &ldquo;Service&rdquo;) provided by the operator of Kin
        (&ldquo;Kin,&rdquo; &ldquo;we,&rdquo; &ldquo;us,&rdquo; or
        &ldquo;our&rdquo;). By creating an account or using the Service you
        agree to be bound by these Terms. If you do not agree, do not use the
        Service.
      </p>

      <h2>1. Description of Service</h2>
      <p>
        Kin is a personal finance management tool that helps you track income
        and expenses, organize transactions into categories, set monthly and
        weekly budgets, schedule and predict upcoming charges, and analyze
        spending trends. The Service may also let you connect external bank
        accounts via third-party aggregators (e.g., Plaid) and forward bank
        notification emails for automatic transaction creation.
      </p>
      <p>
        Kin is informational. It is <strong>not</strong> a bank, broker,
        lender, financial advisor, accountant, or tax professional. Nothing
        Kin shows you constitutes financial, legal, or tax advice.
      </p>

      <h2>2. Eligibility and Accounts</h2>
      <ul>
        <li>You must be at least 13 years old (or the minimum age of digital
          consent in your jurisdiction) to create an account.</li>
        <li>You agree to provide accurate registration information and to
          keep it current.</li>
        <li>You are responsible for safeguarding your password. We strongly
          recommend enabling two-factor authentication in Settings.</li>
        <li>You are responsible for all activity that occurs under your
          account.</li>
      </ul>

      <h2>3. Connecting Bank Accounts</h2>
      <p>
        If you choose to connect a bank account, you authorize Kin to use{" "}
        <strong>Plaid Inc.</strong> (or any other aggregator we configure) to
        access transaction history and account metadata from your financial
        institution. By connecting an account, you also agree to{" "}
        <a
          href="https://plaid.com/legal/#end-user-privacy-policy"
          target="_blank"
          rel="noreferrer noopener"
        >
          Plaid&rsquo;s End User Privacy Policy
        </a>
        .
      </p>
      <p>
        We never see your bank username or password. Plaid handles
        authentication directly with your institution and returns only the
        data needed to power the Service. You can disconnect a bank at any
        time from Settings → Connected accounts.
      </p>

      <h2>4. Acceptable Use</h2>
      <p>You agree not to:</p>
      <ul>
        <li>Use the Service for any unlawful, fraudulent, or harmful
          purpose.</li>
        <li>Attempt to access another user&rsquo;s account or data.</li>
        <li>Reverse-engineer, decompile, or attempt to extract source code
          from the Service except as expressly permitted by law.</li>
        <li>Probe, scan, or test the vulnerability of the Service or
          circumvent its security measures.</li>
        <li>Use automated means to scrape, mirror, or replicate the Service
          beyond ordinary personal use.</li>
        <li>Submit false bank credentials or attempt to connect accounts
          you are not authorized to access.</li>
      </ul>

      <h2>5. Your Content</h2>
      <p>
        You retain ownership of all data you enter into Kin (transactions,
        categories, budgets, rules, notes, etc.). By providing this data, you
        grant Kin a limited, non-exclusive, royalty-free license to store,
        process, and display it as needed to operate the Service for you.
        We do not sell, share, or use your data for advertising.
      </p>

      <h2>6. Subscriptions and Pricing</h2>
      <p>
        The current version of Kin is provided free of charge. Future
        versions may introduce paid plans, in which case the applicable
        pricing, billing terms, and refund policy will be presented to you
        before you purchase. We will not begin charging for any feature you
        currently use without giving you advance notice and the option to
        decline.
      </p>

      <h2>7. Service Availability and Modifications</h2>
      <p>
        We aim to keep Kin available at all times, but we don&rsquo;t
        guarantee uninterrupted access. We may modify, suspend, or
        discontinue features without notice. We will use commercially
        reasonable efforts to communicate material changes that affect your
        experience.
      </p>

      <h2>8. Disclaimers</h2>
      <p>
        THE SERVICE IS PROVIDED &ldquo;AS IS&rdquo; AND &ldquo;AS
        AVAILABLE,&rdquo; WITHOUT WARRANTIES OF ANY KIND, EITHER EXPRESS OR
        IMPLIED, INCLUDING WITHOUT LIMITATION WARRANTIES OF MERCHANTABILITY,
        FITNESS FOR A PARTICULAR PURPOSE, NON-INFRINGEMENT, OR ACCURACY.
      </p>
      <p>
        Transaction data imported from third parties may be delayed,
        incomplete, or incorrect. You are responsible for reconciling Kin
        against your bank&rsquo;s authoritative records and for the accuracy
        of any financial decisions you make based on information shown in
        Kin.
      </p>

      <h2>9. Limitation of Liability</h2>
      <p>
        TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, KIN AND ITS
        OPERATORS SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL,
        CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY LOSS OF PROFITS, REVENUE,
        DATA, OR GOODWILL, ARISING OUT OF OR IN CONNECTION WITH YOUR USE OF
        THE SERVICE. OUR TOTAL CUMULATIVE LIABILITY TO YOU FOR ALL CLAIMS
        ARISING OUT OF OR RELATING TO THE SERVICE SHALL NOT EXCEED ONE
        HUNDRED U.S. DOLLARS ($100) OR THE AMOUNT YOU PAID KIN IN THE TWELVE
        MONTHS PRECEDING THE CLAIM, WHICHEVER IS GREATER.
      </p>

      <h2>10. Termination</h2>
      <p>
        You may delete your account at any time by contacting{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. We may
        suspend or terminate your account if you violate these Terms or if
        we&rsquo;re required to do so by law. On termination, your right to
        use the Service ends immediately and we will delete your data per the
        timeline in our Privacy Policy.
      </p>

      <h2>11. Changes to These Terms</h2>
      <p>
        We may update these Terms from time to time. Material changes will be
        communicated via email and noted at the top of this page. Continued
        use of the Service after the effective date constitutes acceptance of
        the updated Terms.
      </p>

      <h2>12. Governing Law</h2>
      <p>
        These Terms are governed by the laws of the State of Utah, United
        States, without regard to its conflict-of-law principles. Any dispute
        arising out of or related to these Terms or the Service shall be
        resolved in the state or federal courts located in Utah, and you
        consent to personal jurisdiction in those courts.
      </p>

      <h2>13. Contact</h2>
      <p>
        Questions about these Terms? Reach us at{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </>
  );
}
