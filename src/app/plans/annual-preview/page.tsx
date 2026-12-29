import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, Check, Lock, Sparkles } from "lucide-react";
import { OFFICIAL_PLANS } from "@/lib/subscription-config";

export const metadata: Metadata = {
  title: "Annual Pricing UI Preview | KnowledgeStream AI",
  robots: { index: false, follow: false },
};

const BILLING_DEPENDENCIES = [
  {
    area: "Duration Type & Validation",
    file: "src/lib/subscription-config.ts",
    detail:
      "Extend PlanDurationMonths from (1 | 4) to (1 | 4 | 12), update isValidDuration(), add 12-month entries to OFFICIAL_PLANS, and update error messages.",
  },
  {
    area: "Order Creation & Subject Scope",
    file: "src/app/api/subscription/create-order/route.ts",
    detail:
      "Lines 52, 54, 168: validate 12 months and ensure effectiveSubject resolves to ALL_4_SUBJECTS (or approved annual scope) instead of only checking durationMonths === 4.",
  },
  {
    area: "Payment Verification & Webhook",
    file: "src/app/api/subscription/verify-payment/route.ts & src/app/api/razorpay/webhook/route.ts",
    detail:
      "Webhook line 222 calls isValidDuration(notes.durationMonths); ensure upgrade metadata handling stays consistent with create-order.",
  },
  {
    area: "Activation & Expiration",
    file: "src/lib/subscription-service.ts",
    detail:
      "addCalendarMonths(startDate, 12) already handles leap-year clamping (e.g. Feb 29 -> Feb 28). Set Subscription.billingInterval ('ANNUAL' for 12m), update checkCourseAccess line 272 (currently checks durationMonths === 4), and verify upgrade proration fallback basicBase.",
  },
  {
    area: "My Courses & Admin Scope",
    file: "src/app/api/courses/my-courses/route.ts & src/lib/admin/subscription-admin-service.ts",
    detail:
      "Both hardcode activeSub.durationMonths === 4 (lines 153 and 228) when granting all 4 subjects fallback.",
  },
  {
    area: "Pricing & Duration UI",
    file: "src/components/sections/PricingSection.tsx, src/app/plans/duration/page.tsx, src/app/plans/summary/page.tsx",
    detail:
      "PricingSection currently has a non-functional Annual toggle with an unapproved 'Save 20%' badge. Duration page hardcodes [1, 4] and md:grid-cols-2. Summary page checks isValidDuration().",
  },
];

export default function AnnualPricingPreviewPage() {
  if (
    process.env.NODE_ENV === "production" ||
    process.env.VERCEL === "1" ||
    Boolean(process.env.VERCEL_ENV)
  ) {
    notFound();
  }
  const plans = [OFFICIAL_PLANS.BASIC, OFFICIAL_PLANS.PRO];

  return (
    <div className="min-h-screen bg-[#07090F] text-slate-100">
      <div className="border-b border-amber-500/40 bg-amber-950/90">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-start sm:items-center gap-2 text-xs text-amber-200 font-semibold">
          <AlertTriangle size={16} className="shrink-0 text-amber-400 mt-0.5 sm:mt-0" />
          <span>
            KSA-10 ISOLATED PREVIEW — Annual (12-Month) plans are approved in principle only. Exact
            amounts, discounts, and benefits are pending approval. Live checkout is DISABLED and
            existing 1-month / 4-month plans remain untouched.
          </span>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-cyan-400 transition-colors"
          >
            <ArrowLeft size={14} /> Back to Home
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 border border-white/10 px-3 py-1 text-[11px] font-mono text-cyan-300">
            <Lock size={12} /> CHECKOUT LOCKED · PREVIEW ONLY
          </span>
        </div>

        <header className="space-y-3 max-w-3xl">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Annual Subscription Preview (12 Months)
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            Side-by-side preview showing the live 1-Month and 4-Month plans (read directly from{" "}
            <code>OFFICIAL_PLANS</code>) alongside the proposed 12-Month Annual tier placeholder. No
            prices or discount percentages have been invented.
          </p>
        </header>

        {/* Plan Comparison Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {plans.map((plan) => (
            <section
              key={plan.id}
              className="rounded-2xl border border-white/10 bg-slate-900/60 p-6 space-y-5"
            >
              <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <h2 className="text-xl font-extrabold text-white">{plan.name}</h2>
                  <p className="text-xs text-slate-400 mt-1">{plan.tagline}</p>
                </div>
                {plan.id === "PRO" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/20 border border-purple-400/40 px-2.5 py-1 text-[10px] font-bold uppercase text-purple-200 shrink-0">
                    <Sparkles size={11} /> Pro Tier
                  </span>
                )}
              </div>

              {/* Preserved Active Plans */}
              <div className="space-y-3">
                <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-300">
                  Existing Live Durations (Unchanged)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {([1, 4] as const).map((dur) => {
                    const p = plan.durations[dur];
                    return (
                      <div
                        key={dur}
                        className="rounded-xl border border-white/10 bg-slate-950/60 p-4 space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-white">{p.label}</span>
                          <span className="text-[10px] font-mono rounded bg-emerald-500/15 text-emerald-300 px-1.5 py-0.5">
                            LIVE
                          </span>
                        </div>
                        <div className="text-2xl font-black font-mono text-white">
                          &#8377;{p.basePrice}
                        </div>
                        <p className="text-[11px] text-slate-400">
                          &#8377;{p.monthlyRate}/mo · {p.accessDescription}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Proposed Annual Placeholder */}
              <div className="rounded-xl border-2 border-dashed border-amber-400/50 bg-amber-950/15 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-base font-extrabold text-white">
                    12 Months (Annual) — Preview
                  </span>
                  <span className="text-[10px] font-mono font-bold uppercase rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 px-2.5 py-0.5">
                    Pending Approval
                  </span>
                </div>
                <div className="text-2xl font-black font-mono text-amber-200">
                  &#8377;[AMOUNT TBD]
                </div>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  <li className="flex items-start gap-2">
                    <Check size={14} className="text-amber-400 shrink-0 mt-0.5" />
                    <span>Proposed duration: 12 calendar months (one-time payment, zero auto-debit).</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check size={14} className="text-amber-400 shrink-0 mt-0.5" />
                    <span>Discount % / savings badge: [PENDING BUSINESS APPROVAL — not hardcoded].</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check size={14} className="text-amber-400 shrink-0 mt-0.5" />
                    <span>Included benefits &amp; subject scope: [PENDING BUSINESS APPROVAL].</span>
                  </li>
                </ul>
                <button
                  type="button"
                  disabled
                  className="w-full rounded-xl border border-amber-400/30 bg-slate-800/80 py-2.5 text-xs font-bold text-slate-400 cursor-not-allowed inline-flex items-center justify-center gap-2"
                >
                  <Lock size={13} />
                  Checkout Disabled Pending Price &amp; Backend Approval
                </button>
              </div>
            </section>
          ))}
        </div>

        {/* 12-Month Billing Compatibility Checklist */}
        <section className="rounded-2xl border border-white/10 bg-slate-900/60 p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-white">
              12-Month Billing Compatibility Dependencies (Read-Only Audit)
            </h2>
            <p className="text-xs text-slate-400">
              No protected payment or subscription files were modified in this batch. Schema columns{" "}
              <code>Subscription.durationMonths</code> and <code>PaymentOrder.durationMonths</code>{" "}
              are already <code>Int</code>, so storing <code>12</code> requires no Prisma schema
              migration.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {BILLING_DEPENDENCIES.map((dep) => (
              <div
                key={dep.area}
                className="rounded-xl border border-white/10 bg-slate-950/60 p-4 space-y-1"
              >
                <p className="text-sm font-bold text-white">{dep.area}</p>
                <p className="text-[11px] font-mono text-cyan-300 break-all">{dep.file}</p>
                <p className="text-xs text-slate-300 leading-relaxed">{dep.detail}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
