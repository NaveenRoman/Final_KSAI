import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LegalDraftLayout, LegalPlaceholder } from "@/components/legal/LegalDraftLayout";

export const metadata: Metadata = {
  title: "Privacy Policy (Draft Preview) | KnowledgeStream AI",
  robots: { index: false, follow: false },
};

export default function PrivacyDraftPreviewPage() {
  if (
    process.env.NODE_ENV === "production" ||
    process.env.VERCEL === "1" ||
    Boolean(process.env.VERCEL_ENV)
  ) {
    notFound();
  }
  return (
    <LegalDraftLayout
      docType="privacy"
      title="Privacy Policy"
      subtitle="Draft describing how KnowledgeStream AI collects, uses, stores, and shares information, grounded strictly in verified application behavior."
      draftVersion="KSA-08 Draft v0.1"
      missingInfoChecklist={[
        "Full legal entity name and corporate registration details (CIN / incorporation jurisdiction).",
        "Registered office mailing address.",
        "Official privacy / data protection contact email address and Grievance Officer details (if applicable under India DPDP Act 2023 or other jurisdictions).",
        "Formal data retention periods for inactive accounts, chat logs, payment records, and telemetry.",
        "Verified list of production sub-processors, hosting region(s), and database region(s).",
        "Governing jurisdiction, effective date, and formal legal counsel sign-off.",
        "Confirmation of minimum user age policy and parental consent process for minors/students.",
      ]}
      sections={[
        {
          id: "who-we-are",
          heading: "Who We Are & Scope",
          body: (
            <p>
              This Privacy Policy explains how{" "}
              <LegalPlaceholder>[COMPANY LEGAL NAME]</LegalPlaceholder> (operating the
              KnowledgeStream AI platform, referred to as &ldquo;we&rdquo;, &ldquo;us&rdquo;, or
              &ldquo;our&rdquo;) handles personal data when you visit{" "}
              <LegalPlaceholder>[PRODUCTION DOMAIN]</LegalPlaceholder> or use our interactive
              learning, coding, AI tutoring, resume-building, and institutional features.
            </p>
          ),
        },
        {
          id: "data-collected",
          heading: "Information We Collect (Verified Application Data)",
          body: (
            <>
              <p>Based on the current application schema and routes, the platform collects:</p>
              <ul className="list-disc list-inside space-y-1.5 text-slate-300">
                <li>
                  <strong>Account &amp; Profile Data:</strong> Name, email address, verification
                  status, hashed password (never stored in plaintext; hashed with bcrypt), optional
                  profile image, phone number, college, department, current academic year, country,
                  and role (e.g., Student, Faculty, Employee, Admin).
                </li>
                <li>
                  <strong>Authentication &amp; Session Data:</strong> Session tokens, expiration
                  timestamps, IP address, user-agent string, and hashed one-time password (OTP)
                  verification codes with attempt counters and expiry times.
                </li>
                <li>
                  <strong>Learning &amp; Activity Records:</strong> Course enrollments, chapter and
                  lesson progress, quiz scores, coding challenge submissions and code text, XP
                  transactions, streaks, leaderboard snapshots, activity logs, notifications, weekly
                  goals, learning notes, notebook pages, chapter/daily recaps, learning events, and
                  adaptive learning memory/mastery metrics.
                </li>
                <li>
                  <strong>Billing &amp; Subscription Metadata:</strong> Plan tier, duration,
                  start/end dates, currency, base/tax/fee/total amounts, Razorpay order/payment/refund
                  IDs, and webhook event IDs. Raw card numbers or banking credentials are handled by
                  Razorpay and are not stored in our database.
                </li>
                <li>
                  <strong>AI &amp; Code Execution Inputs:</strong> Prompts, chat messages, lesson
                  explanations, interview responses, resume text, and code submitted for tutoring or
                  sandboxed execution.
                </li>
                <li>
                  <strong>Technical &amp; Performance Telemetry:</strong> Operational AI call
                  telemetry (model, latency, token counts, status, error text) and anonymized client
                  performance metrics (LCP, INP, CLS route aggregates held in bounded in-memory
                  storage).
                </li>
              </ul>
            </>
          ),
        },
        {
          id: "cookies-storage",
          heading: "Cookies & Browser Storage",
          body: (
            <p>
              We use authentication session cookies (such as{" "}
              <code>better-auth.session_token</code> and secure HTTPS variants) to keep you signed
              in for up to 7 days and protect authenticated routes. Browser storage
              (<code>localStorage</code> / <code>sessionStorage</code>) is used locally for
              user-scoped UI preferences and conversation restoration (cleared on logout/401).{" "}
              <LegalPlaceholder>[CONFIRM WHETHER ANY ANALYTICS OR MARKETING COOKIES ARE USED]</LegalPlaceholder>
            </p>
          ),
        },
        {
          id: "how-we-use-data",
          heading: "How We Use Information",
          body: (
            <ul className="list-disc list-inside space-y-1.5">
              <li>Create, authenticate, and protect user accounts (including OTP verification and login rate limiting).</li>
              <li>Deliver courses, track progress, compute adaptive mastery/recommendations, XP, streaks, and certificates.</li>
              <li>Generate AI tutoring explanations, recap evaluations, coding hints, interview feedback, and resume assistance.</li>
              <li>Process and verify subscriptions, upgrades, renewals, and refunds via Razorpay.</li>
              <li>Provide institutional analytics to authorized college/faculty accounts scoped to their organization.</li>
              <li>Monitor service reliability, latency, and security incidents.</li>
            </ul>
          ),
        },
        {
          id: "third-party-processors",
          heading: "Service Providers & Third-Party Processing",
          body: (
            <>
              <p>The codebase integrates with the following categories of external services:</p>
              <ul className="list-disc list-inside space-y-1.5">
                <li>
                  <strong>Payments:</strong> Razorpay (order creation, checkout, signature
                  verification, webhooks, refunds).
                </li>
                <li>
                  <strong>AI Inference:</strong> Google Gemini API (via <code>@google/genai</code>)
                  and, where configured, self-hosted Ollama models. Do not submit sensitive personal
                  secrets or confidential third-party data into AI prompts.
                </li>
                <li>
                  <strong>Transactional Email:</strong> Configured SMTP mail server (Nodemailer)
                  and/or Resend API for account OTP and password reset emails.
                </li>
                <li>
                  <strong>Hosting &amp; Database:</strong>{" "}
                  <LegalPlaceholder>[HOSTING PROVIDER, e.g. VERCEL, &amp; DATABASE REGION]</LegalPlaceholder>
                </li>
                <li>
                  <strong>Distributed Rate Limiting (Optional):</strong> Upstash Redis, if enabled in
                  the deployment environment.
                </li>
                <li>
                  <strong>Code Execution Service:</strong> Isolated execution broker pipeline (when
                  enabled in staging/production).
                </li>
              </ul>
              <p>
                We do not sell personal data to third-party data brokers.{" "}
                <LegalPlaceholder>[CONFIRM DATA SHARING POLICY FOR RECRUITERS / COLLEGES]</LegalPlaceholder>
              </p>
            </>
          ),
        },
        {
          id: "retention-rights",
          heading: "Data Retention & Your Rights",
          body: (
            <>
              <p>
                Retention durations for account records, learning history, AI telemetry, and billing
                records must be finalized before publication:{" "}
                <LegalPlaceholder>[INSERT APPROVED RETENTION SCHEDULE]</LegalPlaceholder>.
              </p>
              <p>
                Depending on applicable law, you may request access to, correction of, export of, or
                deletion of your personal data by contacting{" "}
                <LegalPlaceholder>[PRIVACY CONTACT EMAIL]</LegalPlaceholder>. Note that certain
                transaction and audit records may be retained where legally required for accounting
                or tax compliance.
              </p>
            </>
          ),
        },
        {
          id: "children-international",
          heading: "Minors & Cross-Border Transfers",
          body: (
            <p>
              <LegalPlaceholder>[INSERT MINIMUM AGE REQUIREMENT &amp; PARENTAL CONSENT POLICY]</LegalPlaceholder>{" "}
              Because cloud hosting, AI providers, or email services may process data outside your
              country of residence, cross-border transfer disclosures must be reviewed by counsel:{" "}
              <LegalPlaceholder>[INSERT TRANSFER MECHANISM &amp; JURISDICTIONS]</LegalPlaceholder>.
            </p>
          ),
        },
        {
          id: "contact",
          heading: "Contact & Grievance Redressal",
          body: (
            <p>
              Entity: <LegalPlaceholder>[COMPANY LEGAL NAME]</LegalPlaceholder>
              <br />
              Address: <LegalPlaceholder>[REGISTERED OFFICE ADDRESS]</LegalPlaceholder>
              <br />
              Privacy Email: <LegalPlaceholder>[PRIVACY CONTACT EMAIL]</LegalPlaceholder>
              <br />
              Grievance Officer: <LegalPlaceholder>[NAME, DESIGNATION, &amp; CONTACT]</LegalPlaceholder>
            </p>
          ),
        },
      ]}
    />
  );
}
