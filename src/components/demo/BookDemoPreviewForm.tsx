"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Mail,
  Send,
  ShieldAlert,
} from "lucide-react";

interface DemoFormState {
  fullName: string;
  email: string;
  organization: string;
  role: string;
  teamSize: string;
  interest: string;
  preferredSlot: string;
  message: string;
}

type FormErrors = Partial<Record<keyof DemoFormState, string>>;

const INITIAL_STATE: DemoFormState = {
  fullName: "",
  email: "",
  organization: "",
  role: "Student / Individual",
  teamSize: "1-25",
  interest: "Interactive Coding Courses (C, C++, Java, Python)",
  preferredSlot: "",
  message: "",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validateDemoForm(values: DemoFormState): FormErrors {
  const errors: FormErrors = {};

  if (values.fullName.trim().length < 2) {
    errors.fullName = "Please enter your full name (at least 2 characters).";
  }
  if (!EMAIL_RE.test(values.email.trim())) {
    errors.email = "Please enter a valid work or institutional email address.";
  }
  if (values.organization.trim().length < 2) {
    errors.organization = "Please enter your college, company, or organization name.";
  }
  if (!values.role.trim()) {
    errors.role = "Please select your role.";
  }
  if (!values.interest.trim()) {
    errors.interest = "Please select a primary interest.";
  }
  if (values.message.trim().length > 1000) {
    errors.message = "Please keep additional notes under 1,000 characters.";
  }

  return errors;
}

export function BookDemoPreviewForm() {
  const [values, setValues] = useState<DemoFormState>(INITIAL_STATE);
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Partial<Record<keyof DemoFormState, boolean>>>({});
  const [previewPayload, setPreviewPayload] = useState<DemoFormState | null>(null);

  const updateField = <K extends keyof DemoFormState>(key: K, value: DemoFormState[K]) => {
    const next = { ...values, [key]: value };
    setValues(next);
    if (touched[key]) {
      setErrors(validateDemoForm(next));
    }
    if (previewPayload) {
      setPreviewPayload(null);
    }
  };

  const handleBlur = (key: keyof DemoFormState) => {
    setTouched((prev) => ({ ...prev, [key]: true }));
    setErrors(validateDemoForm(values));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const allTouched: Partial<Record<keyof DemoFormState, boolean>> = {
      fullName: true,
      email: true,
      organization: true,
      role: true,
      teamSize: true,
      interest: true,
      preferredSlot: true,
      message: true,
    };
    setTouched(allTouched);
    const nextErrors = validateDemoForm(values);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setPreviewPayload(null);
      return;
    }

    // PREVIEW ONLY: Zero network request is dispatched and no destination email is invented.
    setPreviewPayload({
      ...values,
      fullName: values.fullName.trim(),
      email: values.email.trim(),
      organization: values.organization.trim(),
      preferredSlot: values.preferredSlot.trim(),
      message: values.message.trim(),
    });
  };

  return (
    <div className="min-h-screen bg-[#07090F] text-slate-100">
      {/* Preview Guard Banner */}
      <div className="border-b border-amber-500/40 bg-amber-950/90">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3 flex items-start sm:items-center gap-2 text-xs text-amber-200 font-semibold">
          <AlertTriangle size={16} className="shrink-0 text-amber-400 mt-0.5 sm:mt-0" />
          <span>
            KSA-09 LOCAL PREVIEW — Live email submission is intentionally disabled pending approval
            of the destination email address (<code>BOOK_DEMO_RECIPIENT_EMAIL</code>).
          </span>
        </div>
      </div>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-cyan-400 transition-colors"
          >
            <ArrowLeft size={14} /> Back to Home
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 border border-white/10 px-3 py-1 text-[11px] font-mono text-cyan-300">
            <Calendar size={12} /> ISOLATED PREVIEW · NO LIVE SEND
          </span>
        </div>

        <header className="space-y-3">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Book a KnowledgeStream AI Demo
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
            Preview of the validated demo request form for institutions, faculty, recruiters, and
            teams. Submitting here validates all inputs locally and displays the sanitized payload
            without sending email.
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Form */}
          <form
            noValidate
            onSubmit={handleSubmit}
            className="lg:col-span-8 rounded-2xl border border-white/10 bg-slate-900/60 p-6 sm:p-7 space-y-5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="demo-full-name" className="block text-xs font-semibold text-slate-200">
                  Full Name <span className="text-rose-400">*</span>
                </label>
                <input
                  id="demo-full-name"
                  type="text"
                  autoComplete="name"
                  value={values.fullName}
                  onChange={(e) => updateField("fullName", e.target.value)}
                  onBlur={() => handleBlur("fullName")}
                  aria-invalid={Boolean(errors.fullName)}
                  aria-describedby={errors.fullName ? "err-full-name" : undefined}
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
                {errors.fullName && (
                  <p id="err-full-name" className="text-xs text-rose-300">
                    {errors.fullName}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="demo-email" className="block text-xs font-semibold text-slate-200">
                  Work / Institutional Email <span className="text-rose-400">*</span>
                </label>
                <input
                  id="demo-email"
                  type="email"
                  autoComplete="email"
                  value={values.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  onBlur={() => handleBlur("email")}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? "err-email" : undefined}
                  placeholder="you@institution.edu"
                  className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
                {errors.email && (
                  <p id="err-email" className="text-xs text-rose-300">
                    {errors.email}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="demo-org" className="block text-xs font-semibold text-slate-200">
                  Organization / College <span className="text-rose-400">*</span>
                </label>
                <input
                  id="demo-org"
                  type="text"
                  autoComplete="organization"
                  value={values.organization}
                  onChange={(e) => updateField("organization", e.target.value)}
                  onBlur={() => handleBlur("organization")}
                  aria-invalid={Boolean(errors.organization)}
                  aria-describedby={errors.organization ? "err-org" : undefined}
                  placeholder="Organization or college name"
                  className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
                {errors.organization && (
                  <p id="err-org" className="text-xs text-rose-300">
                    {errors.organization}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="demo-role" className="block text-xs font-semibold text-slate-200">
                  Your Role <span className="text-rose-400">*</span>
                </label>
                <select
                  id="demo-role"
                  value={values.role}
                  onChange={(e) => updateField("role", e.target.value)}
                  onBlur={() => handleBlur("role")}
                  className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                >
                  <option>Student / Individual</option>
                  <option>Faculty / Educator</option>
                  <option>College Administrator</option>
                  <option>Engineering Manager / Recruiter</option>
                  <option>Other</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="demo-team-size" className="block text-xs font-semibold text-slate-200">
                  Estimated Learners / Team Size
                </label>
                <select
                  id="demo-team-size"
                  value={values.teamSize}
                  onChange={(e) => updateField("teamSize", e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                >
                  <option value="1-25">1 – 25</option>
                  <option value="26-100">26 – 100</option>
                  <option value="101-500">101 – 500</option>
                  <option value="500+">500+</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="demo-slot" className="block text-xs font-semibold text-slate-200">
                  Preferred Date / Time Window
                </label>
                <input
                  id="demo-slot"
                  type="text"
                  value={values.preferredSlot}
                  onChange={(e) => updateField("preferredSlot", e.target.value)}
                  placeholder="e.g., Weekdays 2–5 PM IST"
                  className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="demo-interest" className="block text-xs font-semibold text-slate-200">
                Primary Interest <span className="text-rose-400">*</span>
              </label>
              <select
                id="demo-interest"
                value={values.interest}
                onChange={(e) => updateField("interest", e.target.value)}
                onBlur={() => handleBlur("interest")}
                className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
              >
                <option>Interactive Coding Courses (C, C++, Java, Python)</option>
                <option>Pro AI Teacher &amp; Adaptive Learning</option>
                <option>Institutional / College Analytics</option>
                <option>AI Interview Prep &amp; Resume Studio</option>
                <option>Full Platform Walkthrough</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="demo-message" className="block text-xs font-semibold text-slate-200">
                Additional Notes <span className="text-slate-500 font-normal">(optional, max 1,000 chars)</span>
              </label>
              <textarea
                id="demo-message"
                rows={4}
                value={values.message}
                onChange={(e) => updateField("message", e.target.value)}
                onBlur={() => handleBlur("message")}
                aria-invalid={Boolean(errors.message)}
                placeholder="Share your goals, curriculum focus, or questions for the walkthrough."
                className="w-full rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none resize-y"
              />
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>{errors.message ? <span className="text-rose-300">{errors.message}</span> : "No sensitive data required."}</span>
                <span>{values.message.length}/1000</span>
              </div>
            </div>

            <button
              type="submit"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 px-6 py-3 text-sm font-bold text-white shadow-lg hover:brightness-110 transition-all cursor-pointer"
            >
              <Send size={15} />
              Validate &amp; Preview Request (No Email Sent)
            </button>

            {previewPayload && (
              <div
                role="status"
                className="rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-4 space-y-2.5"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                  <CheckCircle2 size={16} />
                  Form validated locally — no live email was dispatched.
                </div>
                <p className="text-xs text-slate-300">
                  Once <code>BOOK_DEMO_RECIPIENT_EMAIL</code> is approved and configured, the
                  server route will deliver this payload via the existing email transport in{" "}
                  <code>src/lib/email-template.ts</code>:
                </p>
                <pre className="overflow-x-auto rounded-lg bg-slate-950 p-3 text-[11px] text-cyan-200 border border-white/10">
                  {JSON.stringify(
                    {
                      destination: "[PENDING: BOOK_DEMO_RECIPIENT_EMAIL]",
                      deliveryMode: "PREVIEW_DISABLED",
                      submittedAt: new Date().toISOString(),
                      payload: previewPayload,
                    },
                    null,
                    2
                  )}
                </pre>
              </div>
            )}
          </form>

          {/* Delivery Status Sidebar */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 space-y-3 text-xs">
              <div className="flex items-center gap-2 font-bold text-white">
                <Mail size={15} className="text-cyan-400" />
                Email Delivery Readiness
              </div>
              <ul className="space-y-2 text-slate-300">
                <li>
                  <span className="font-semibold text-emerald-300">Available:</span>{" "}
                  <code>nodemailer</code> SMTP transport (465 &rarr; 587 fallback) and Resend REST
                  API fallback in <code>src/lib/email-template.ts</code>.
                </li>
                <li>
                  <span className="font-semibold text-amber-300">Pending:</span> Approved company
                  destination address (<code>BOOK_DEMO_RECIPIENT_EMAIL</code>).
                </li>
                <li>
                  <span className="font-semibold text-amber-300">Recommended before launch:</span>{" "}
                  Dedicated server route with rate limiting, honeypot/spam protection, HTML escaping,
                  and SMTP TLS verification (<code>rejectUnauthorized: true</code>).
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-amber-500/30 bg-amber-950/20 p-5 space-y-2 text-xs text-amber-100/90">
              <div className="flex items-center gap-2 font-bold text-amber-200">
                <ShieldAlert size={15} className="text-amber-400" />
                Disabled Intentionally
              </div>
              <p>
                Per release rules, no destination email address has been invented and{" "}
                <code>CTASection.tsx</code> has not been switched to a live endpoint yet.
              </p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
