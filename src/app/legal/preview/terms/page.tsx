import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LegalDraftLayout, LegalPlaceholder } from "@/components/legal/LegalDraftLayout";

export const metadata: Metadata = {
  title: "Terms & Conditions (Draft Preview) | KnowledgeStream AI",
  robots: { index: false, follow: false },
};

export default function TermsDraftPreviewPage() {
  if (
    process.env.NODE_ENV === "production" ||
    process.env.VERCEL === "1" ||
    Boolean(process.env.VERCEL_ENV)
  ) {
    notFound();
  }
  return (
    <LegalDraftLayout
      docType="terms"
      title="Terms of Service & Conditions"
      subtitle="Draft terms governing account registration, subscriptions, AI-assisted features, code execution, acceptable use, and intellectual property."
      draftVersion="KSA-08 Draft v0.1"
      missingInfoChecklist={[
        "Full legal entity name, registered address, and corporate registration number.",
        "Refund, cancellation, and cooling-off policy approved by finance/legal.",
        "Official support, billing, and legal notice email addresses.",
        "Approved pricing and benefits if/when annual (12-month) plans are introduced.",
        "Governing law, exclusive courts/arbitration venue, and limitation-of-liability caps.",
        "Brand naming decision: standardize 'KnowledgeStream AI' vs legacy 'Codexa' references in checkout/subscription UI.",
        "Formal counsel approval prior to replacing '#' links on signup and footers.",
      ]}
      sections={[
        {
          id: "acceptance",
          heading: "Acceptance of Terms",
          body: (
            <p>
              By creating an account or accessing services operated by{" "}
              <LegalPlaceholder>[COMPANY LEGAL NAME]</LegalPlaceholder> (&ldquo;KnowledgeStream
              AI&rdquo;), you agree to be bound by these Terms of Service and our Privacy Policy. If
              you are using the platform on behalf of an institution or employer, you represent that
              you have authority to bind that organization.
            </p>
          ),
        },
        {
          id: "accounts",
          heading: "Accounts, Roles & Security",
          body: (
            <ul className="list-disc list-inside space-y-1.5">
              <li>You must provide accurate registration information and keep your password confidential.</li>
              <li>Email verification via one-time passcode (OTP) is required where enforced by account flows.</li>
              <li>Role-based permissions (Student, Faculty, Employee, Admin, etc.) are assigned by the platform; attempts to bypass authorization or escalate privileges are strictly prohibited.</li>
              <li>Demo/QA test accounts are restricted to isolated evaluation purposes and may be disabled or reset without notice.</li>
            </ul>
          ),
        },
        {
          id: "subscriptions-payments",
          heading: "Subscriptions, Billing & Payments",
          body: (
            <>
              <p>
                Current live paid plans are offered as one-time, non-auto-debiting subscriptions
                processed through Razorpay in INR (currently 1-month and 4-month Basic and Pro tiers,
                plus applicable GST and any disclosed gateway fees calculated server-side).
              </p>
              <ul className="list-disc list-inside space-y-1.5">
                <li>
                  <strong>Access Scope:</strong> Basic (1 month) grants access to one selected
                  subject (Python, Java, C, or C++). Basic (4 months) and Pro plans include all four
                  subjects; Pro also unlocks career tools (AI interview preparation and resume
                  builder).
                </li>
                <li>
                  <strong>Upgrades &amp; Renewals:</strong> Upgrades from an active Basic plan to
                  Pro apply prorated unused entitlement credit as calculated server-side. Renewals
                  extend from the active expiration timestamp when applicable.
                </li>
                <li>
                  <strong>Annual Plans:</strong> Annual (12-month) subscription options are{" "}
                  <em>approved in principle only</em> and are not currently active for checkout
                  pending finalized pricing, benefits, and backend approval.
                </li>
                <li>
                  <strong>Refunds &amp; Cancellations:</strong>{" "}
                  <LegalPlaceholder>[INSERT APPROVED REFUND &amp; CANCELLATION POLICY]</LegalPlaceholder>
                </li>
              </ul>
            </>
          ),
        },
        {
          id: "ai-features",
          heading: "AI-Assisted Learning & Output Disclaimer",
          body: (
            <p>
              KnowledgeStream AI uses automated AI models (including Google Gemini and optional
              configured models) to provide tutoring explanations, recap evaluations, code hints,
              interview feedback, and resume suggestions. AI outputs may occasionally be inaccurate,
              incomplete, or unsuitable for production use. You are responsible for reviewing and
              testing any generated code, resume content, or study advice before relying on it in
              academic, employment, or production contexts.
            </p>
          ),
        },
        {
          id: "code-execution",
          heading: "Acceptable Use & Code Execution Rules",
          body: (
            <>
              <p>When using the editor, coding challenges, or sandboxed execution features, you agree not to:</p>
              <ul className="list-disc list-inside space-y-1.5">
                <li>Execute malicious code, attempt container/sandbox escapes, mine cryptocurrency, perform network attacks, or abuse compute/rate limits.</li>
                <li>Submit credentials, secrets, unlawful material, or content infringing third-party rights.</li>
                <li>Scrape, reverse-engineer, bypass payment gates, or interfere with platform integrity.</li>
                <li>Misrepresent AI-generated solutions where prohibited by your institution&apos;s academic integrity policy.</li>
              </ul>
            </>
          ),
        },
        {
          id: "intellectual-property",
          heading: "Intellectual Property",
          body: (
            <p>
              Course curricula, interface design, software, visual assets, and platform branding are
              owned by <LegalPlaceholder>[COMPANY LEGAL NAME]</LegalPlaceholder> or its licensors.
              You retain rights to original code and notes you author, while granting us a limited
              license to store, display, evaluate, and process them solely to provide the service.{" "}
              <LegalPlaceholder>[CONFIRM LICENSE SCOPE FOR PUBLIC SHOWCASES / LEADERBOARDS]</LegalPlaceholder>
            </p>
          ),
        },
        {
          id: "disclaimers-liability",
          heading: "Disclaimers, Liability & Termination",
          body: (
            <>
              <p>
                The service is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo;
                basis without warranties of uninterrupted availability, job placement, or specific
                exam outcomes.
              </p>
              <p>
                <LegalPlaceholder>[INSERT COUNSEL-APPROVED LIMITATION OF LIABILITY &amp; INDEMNIFICATION CLAUSES]</LegalPlaceholder>
              </p>
              <p>
                We may suspend or terminate accounts that violate these Terms or pose security or
                payment-fraud risks.
              </p>
            </>
          ),
        },
        {
          id: "governing-law",
          heading: "Governing Law & Contact",
          body: (
            <p>
              Governing Law &amp; Dispute Resolution:{" "}
              <LegalPlaceholder>[INSERT COUNTRY/STATE, ARBITRATION OR COURT JURISDICTION]</LegalPlaceholder>
              <br />
              Legal Notices: <LegalPlaceholder>[LEGAL / SUPPORT EMAIL ADDRESS]</LegalPlaceholder>
              <br />
              Address: <LegalPlaceholder>[REGISTERED OFFICE ADDRESS]</LegalPlaceholder>
            </p>
          ),
        },
      ]}
    />
  );
}
