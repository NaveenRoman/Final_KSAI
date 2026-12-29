import React from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, Shield, FileText, Lock } from "lucide-react";

export interface LegalSection {
  id: string;
  heading: string;
  body: React.ReactNode;
}

interface LegalDraftLayoutProps {
  docType: "privacy" | "terms" | "security";
  title: string;
  subtitle: string;
  draftVersion: string;
  missingInfoChecklist: string[];
  sections: LegalSection[];
}

export function LegalPlaceholder({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-block rounded bg-amber-500/20 border border-amber-400/50 px-1.5 py-0.5 font-mono text-[0.85em] font-semibold text-amber-200">
      {children}
    </span>
  );
}

export function LegalDraftLayout({
  docType,
  title,
  subtitle,
  draftVersion,
  missingInfoChecklist,
  sections,
}: LegalDraftLayoutProps) {
  const Icon = docType === "privacy" ? Shield : docType === "terms" ? FileText : Lock;

  return (
    <div className="min-h-screen bg-[#07090F] text-slate-100">
      {/* Unapproved Draft Notice Banner */}
      <div className="sticky top-0 z-40 border-b border-amber-500/40 bg-amber-950/95 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-start sm:items-center gap-2 text-amber-200 font-semibold">
            <AlertTriangle size={16} className="shrink-0 text-amber-400 mt-0.5 sm:mt-0" />
            <span>
              DRAFT FOR COMPANY &amp; LEGAL REVIEW ONLY — NOT APPROVED FOR PUBLICATION. Contains
              unfilled company placeholders highlighted in amber.
            </span>
          </div>
          <span className="font-mono text-[11px] text-amber-300/90 shrink-0">
            {draftVersion}
          </span>
        </div>
      </div>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-10">
        {/* Preview Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-cyan-400 transition-colors"
          >
            <ArrowLeft size={14} /> Back to Home
          </Link>
          <nav aria-label="Legal draft previews" className="flex flex-wrap items-center gap-2 text-xs">
            <Link
              href="/legal/preview/privacy"
              className={`px-3 py-1.5 rounded-lg border transition-colors ${
                docType === "privacy"
                  ? "bg-cyan-500/20 border-cyan-400/50 text-cyan-200 font-bold"
                  : "border-white/10 text-slate-300 hover:border-white/25"
              }`}
            >
              Privacy Draft
            </Link>
            <Link
              href="/legal/preview/terms"
              className={`px-3 py-1.5 rounded-lg border transition-colors ${
                docType === "terms"
                  ? "bg-cyan-500/20 border-cyan-400/50 text-cyan-200 font-bold"
                  : "border-white/10 text-slate-300 hover:border-white/25"
              }`}
            >
              Terms Draft
            </Link>
            <Link
              href="/legal/preview/security"
              className={`px-3 py-1.5 rounded-lg border transition-colors ${
                docType === "security"
                  ? "bg-cyan-500/20 border-cyan-400/50 text-cyan-200 font-bold"
                  : "border-white/10 text-slate-300 hover:border-white/25"
              }`}
            >
              Security Draft
            </Link>
          </nav>
        </div>

        {/* Document Header */}
        <header className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-white/10 text-xs font-mono text-cyan-300">
            <Icon size={14} />
            <span>ISOLATED PREVIEW ROUTE · NOINDEX</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            {title}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-3xl leading-relaxed">
            {subtitle}
          </p>
          <p className="text-xs text-slate-400">
            Effective Date: <LegalPlaceholder>[EFFECTIVE DATE — TO BE SET ON APPROVAL]</LegalPlaceholder>
            {" · "}Last Updated (Draft): 2026-12-29
          </p>
        </header>

        {/* Missing Company Information Checklist */}
        <section
          aria-labelledby="missing-info-heading"
          className="rounded-2xl border border-amber-500/30 bg-amber-950/20 p-5 space-y-3"
        >
          <h2 id="missing-info-heading" className="text-sm font-bold text-amber-200">
            Missing Company &amp; Legal Information Required Before Publication
          </h2>
          <ul className="list-disc list-inside space-y-1.5 text-xs text-amber-100/90">
            {missingInfoChecklist.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        {/* Table of Contents */}
        <nav
          aria-label="Document sections"
          className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 space-y-2"
        >
          <p className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400">
            Contents
          </p>
          <ol className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-cyan-300 list-decimal list-inside">
            {sections.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className="hover:underline">
                  {section.heading}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {/* Sections */}
        <article className="space-y-8">
          {sections.map((section, idx) => (
            <section
              key={section.id}
              id={section.id}
              className="rounded-2xl border border-white/10 bg-slate-900/40 p-6 space-y-3 scroll-mt-24"
            >
              <h2 className="text-lg font-bold text-white">
                {idx + 1}. {section.heading}
              </h2>
              <div className="text-sm text-slate-300 leading-relaxed space-y-3">
                {section.body}
              </div>
            </section>
          ))}
        </article>

        <footer className="border-t border-white/10 pt-6 text-xs text-slate-400 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>
            Draft prepared from verified codebase behavior on branch{" "}
            <code className="text-slate-300">fix/ksai-promotion-readiness</code>.
          </span>
          <span>Legal counsel review required prior to live publication.</span>
        </footer>
      </main>
    </div>
  );
}
