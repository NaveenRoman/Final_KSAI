import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LegalDraftLayout, LegalPlaceholder } from "@/components/legal/LegalDraftLayout";

export const metadata: Metadata = {
  title: "Security Overview (Draft Preview) | KnowledgeStream AI",
  robots: { index: false, follow: false },
};

export default function SecurityDraftPreviewPage() {
  if (
    process.env.NODE_ENV === "production" ||
    process.env.VERCEL === "1" ||
    Boolean(process.env.VERCEL_ENV)
  ) {
    notFound();
  }
  return (
    <LegalDraftLayout
      docType="security"
      title="Security Overview"
      subtitle="Draft public security overview reflecting ONLY controls verified in the repository. No unverified certifications or compliance claims are included."
      draftVersion="KSA-08 Draft v0.1"
      missingInfoChecklist={[
        "Responsible disclosure / security vulnerability contact email (e.g. security@...) and PGP key if used.",
        "Confirmed production hosting, database encryption-at-rest, and backup/DR specifications.",
        "Production TLS/HSTS/CSP header verification results (current next.config.ts sets nosniff, SAMEORIGIN, and Referrer-Policy; CSP is not yet configured there).",
        "Incident response SLA and customer breach-notification timeline approved by leadership.",
        "Explicit confirmation that NO SOC 2 / ISO 27001 / GDPR / HIPAA certification claims are made unless formally audited.",
        "Confirmation of live Django -> Broker -> Docker (runsc) sandbox deployment status.",
        "Remediation confirmation for SMTP TLS rejectUnauthorized: false setting in src/lib/email-template.ts before final security attestation.",
      ]}
      sections={[
        {
          id: "authentication-sessions",
          heading: "Authentication & Session Protection",
          body: (
            <ul className="list-disc list-inside space-y-1.5">
              <li>
                <strong>Password Hashing:</strong> Passwords are hashed using{" "}
                <code>bcryptjs</code> (cost factor 10) and are never stored in plaintext.
              </li>
              <li>
                <strong>Session Management:</strong> Better Auth issues database-backed sessions
                with a 7-day expiration window and cookie caching disabled. Protected routes enforce
                <code>Cache-Control: private, no-store, no-cache, must-revalidate</code> to reduce
                browser back-button exposure after logout.
              </li>
              <li>
                <strong>Privilege Hardening:</strong> Database hooks prevent user-initiated updates
                to sensitive fields (<code>role</code>, <code>provider</code>,{" "}
                <code>passwordHash</code>) via profile update endpoints.
              </li>
              <li>
                <strong>Login Rate Limiting &amp; Demo Isolation:</strong> Dedicated authentication
                rate limiting is implemented, and disabled demo accounts are blocked at session
                creation.
              </li>
            </ul>
          ),
        },
        {
          id: "payment-security",
          heading: "Payment Security & Integrity",
          body: (
            <ul className="list-disc list-inside space-y-1.5">
              <li>
                <strong>Server-Side Pricing:</strong> Subscription prices, GST, gateway fees, and
                upgrade proration credits are calculated exclusively on the server; client-submitted
                amounts are never trusted.
              </li>
              <li>
                <strong>Gateway Offloading:</strong> Payments are processed via Razorpay. Raw card
                details do not pass through or reside in KnowledgeStream AI&apos;s database.
              </li>
              <li>
                <strong>Verification &amp; Anti-Replay:</strong> Payment orders are verified
                cryptographically, webhooks deduplicate events via <code>WebhookEvent</code>, and
                subscription activation runs inside a serializable transaction with unique{" "}
                <code>paymentId</code> enforcement.
              </li>
              <li>
                <strong>Demo Safeguard:</strong> Active Demo QA accounts are blocked server-side
                from initiating real Razorpay orders.
              </li>
            </ul>
          ),
        },
        {
          id: "code-execution-isolation",
          heading: "Code Execution Isolation",
          body: (
            <p>
              Direct Node.js host execution and local <code>child_process</code> Docker spawning are
              disabled in the application codebase (<code>src/lib/code-execution.ts</code> and{" "}
              <code>src/lib/sandbox/docker-sandbox.ts</code>). Execution requests are designed to
              fail closed (HTTP 503) unless routed through an authenticated, HMAC-SHA256-signed
              Django &rarr; Broker &rarr; Docker (<code>runsc</code>/gVisor) pipeline.{" "}
              <LegalPlaceholder>[CONFIRM PRODUCTION BROKER &amp; SANDBOX DEPLOYMENT STATUS]</LegalPlaceholder>
            </p>
          ),
        },
        {
          id: "http-ai-controls",
          heading: "Application Headers & AI Safeguards",
          body: (
            <ul className="list-disc list-inside space-y-1.5">
              <li>
                <strong>HTTP Headers (<code>next.config.ts</code>):</strong>{" "}
                <code>X-Content-Type-Options: nosniff</code>,{" "}
                <code>X-Frame-Options: SAMEORIGIN</code>, and{" "}
                <code>Referrer-Policy: strict-origin-when-cross-origin</code>. Note: A strict
                Content-Security-Policy (CSP) is not currently configured in{" "}
                <code>next.config.ts</code>.
              </li>
              <li>
                <strong>AI Abuse &amp; Cost Controls:</strong> Per-user and guest request-rate
                limits, bounded concurrency slots, request timeouts, and optional Upstash Redis
                distributed limiting help guard AI endpoints against abuse.
              </li>
              <li>
                <strong>Telemetry Bounds:</strong> Performance RUM ingestion enforces payload size
                limits (8 KB), rate limiting, and bounded in-memory storage.
              </li>
            </ul>
          ),
        },
        {
          id: "known-gaps",
          heading: "Important Pre-Publication Disclosures (Internal Review)",
          body: (
            <ul className="list-disc list-inside space-y-1.5">
              <li>
                <strong>No External Certifications Claimed:</strong> This draft deliberately makes{" "}
                <em>no</em> claims of SOC 2, ISO 27001, PCI-DSS Level 1 merchant attestation,
                HIPAA, or GDPR certification.
              </li>
              <li>
                <strong>SMTP TLS Note:</strong> The repository&apos;s Nodemailer fallback in{" "}
                <code>src/lib/email-template.ts</code> currently sets{" "}
                <code>tls.rejectUnauthorized: false</code>; engineering should review and tighten
                certificate verification in production.
              </li>
              <li>
                <strong>Infrastructure Details Pending:</strong> Hosting region, database backup
                frequency, and encryption-at-rest attestations require operations confirmation:{" "}
                <LegalPlaceholder>[INSERT INFRASTRUCTURE DETAILS]</LegalPlaceholder>.
              </li>
            </ul>
          ),
        },
        {
          id: "vulnerability-reporting",
          heading: "Responsible Disclosure & Contact",
          body: (
            <p>
              If you believe you have discovered a security vulnerability in KnowledgeStream AI,
              please report it privately to{" "}
              <LegalPlaceholder>[SECURITY CONTACT EMAIL]</LegalPlaceholder> with reproduction steps
              and avoid accessing other users&apos; data or disrupting the service.
              <br />
              Response Target: <LegalPlaceholder>[APPROVED ACKNOWLEDGMENT SLA]</LegalPlaceholder>
            </p>
          ),
        },
      ]}
    />
  );
}
