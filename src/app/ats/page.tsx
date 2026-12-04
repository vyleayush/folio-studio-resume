'use client';

import { AlertCircle, CheckCircle2, Copy, FileSearch, ShieldAlert, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { analyzeResumeTS } from '@/lib/resume/engines';
import { RESUME_TEMPLATES } from '@/lib/resume/templates';
import { useResumeStore } from '@/store/resume-store';

export default function AtsCheckerPage() {
  const resumes = useResumeStore((s) => s.resumes);
  const activeResumeId = useResumeStore((s) => s.activeResumeId);
  const updateActiveResume = useResumeStore((s) => s.updateActiveResume);
  const active = useMemo(() => resumes.find((r) => r.id === activeResumeId) ?? resumes[0], [resumes, activeResumeId]);
  const [copied, setCopied] = useState(false);

  const report = useMemo(() => (active ? analyzeResumeTS(active) : null), [active]);
  const activeTemplate = useMemo(
    () => RESUME_TEMPLATES.find((t) => t.id === active?.templateId),
    [active?.templateId],
  );

  if (!active || !report) return null;

  const { atsReport } = report;
  const atsSafeTemplates = RESUME_TEMPLATES.filter((t) => t.atsRecommended);

  const handleCopyPlainText = async () => {
    await navigator.clipboard.writeText(atsReport.plainTextPreview);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const applyTemplate = (tplId: string) => {
    const spec = RESUME_TEMPLATES.find((t) => t.id === tplId);
    if (!spec) return;
    updateActiveResume((cur) => ({
      ...cur,
      templateId: spec.id,
      style: { ...cur.style, fontFamily: spec.defaultFont, accentColor: spec.defaultAccent },
    }));
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">ATS Compatibility & Parser Preview</h1>
          <p className="text-xs text-[var(--fs-text-secondary)]">
            Inspect how Applicant Tracking Systems extract structure, contact metadata, and plain text from{' '}
            <strong>{active.title}</strong>.
          </p>
        </div>
        <Link
          href="/job-match"
          className="pressable inline-flex items-center gap-1.5 rounded-full bg-[var(--fs-accent)] px-4 py-2 text-xs font-semibold text-white"
        >
          <Sparkles className="size-3.5" />
          Compare Against Job Description
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Readability Card */}
        <div className="rounded-2xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 flex flex-col gap-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--fs-text-tertiary)]">
              ATS Structural Readability
            </span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-4xl font-bold tabular-nums">{atsReport.readabilityScore}</span>
              <span className="text-xs text-[var(--fs-text-secondary)]">/ 100</span>
            </div>
            <p className="mt-2 text-xs text-[var(--fs-text-secondary)] leading-relaxed">{atsReport.disclaimer}</p>
          </div>

          <div className="border-t border-[var(--fs-border)] pt-3">
            <div className="flex items-center justify-between text-xs font-semibold mb-2">
              <span>Current Template</span>
              <span className={activeTemplate?.atsRecommended ? 'text-emerald-500' : 'text-amber-500'}>
                {activeTemplate?.name ?? active.templateId}
              </span>
            </div>
            {!activeTemplate?.atsRecommended && (
              <p className="text-xs text-amber-500 mb-2">
                Two-column sidebar layouts can reorder text lines in older ATS parsers. Consider switching to a strict single-column template below for online portals.
              </p>
            )}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {atsSafeTemplates.slice(0, 4).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => applyTemplate(t.id)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                    active.templateId === t.id
                      ? 'border-[var(--fs-accent)] bg-[var(--fs-accent)]/10 text-[var(--fs-accent)]'
                      : 'border-[var(--fs-border)] bg-[var(--fs-canvas)]'
                  }`}
                >
                  Use {t.name}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-[var(--fs-border)] pt-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--fs-text-tertiary)]">
              Structural Checks ({atsReport.issues.length} flagged)
            </span>
            <div className="mt-2 flex flex-col gap-2">
              {atsReport.issues.length === 0 ? (
                <div className="flex items-center gap-2 text-xs text-emerald-500">
                  <CheckCircle2 className="size-4 shrink-0" />
                  <span>No structural ATS parsing hazards detected.</span>
                </div>
              ) : (
                atsReport.issues.map((issue) => (
                  <div
                    key={issue}
                    className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-[var(--fs-text-primary)]"
                  >
                    <ShieldAlert className="size-4 text-amber-500 shrink-0 mt-0.5" />
                    <span>{issue}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Plain Text Extraction Preview */}
        <div className="lg:col-span-2 rounded-2xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileSearch className="size-4 text-[var(--fs-accent)]" />
              <h2 className="text-sm font-semibold">Extracted Plain-Text Reading Order</h2>
            </div>
            <button
              type="button"
              onClick={handleCopyPlainText}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-1.5 text-xs font-medium hover:border-[var(--fs-accent)]"
            >
              <Copy className="size-3.5" />
              {copied ? 'Copied!' : 'Copy Plain Text'}
            </button>
          </div>
          <p className="text-xs text-[var(--fs-text-secondary)]">
            This is the unformatted token stream exposed by vector text extraction when a recruiter&apos;s ATS ingests your PDF or DOCX.
          </p>
          <pre className="max-h-[540px] overflow-auto rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-[var(--fs-text-primary)]">
            {atsReport.plainTextPreview}
          </pre>
          <div className="flex items-center gap-2 text-[11px] text-[var(--fs-text-tertiary)]">
            <AlertCircle className="size-3.5 shrink-0" />
            <span>
              Check that headings, dates, employer titles, and technical terms appear cleanly in sequence without garbled characters.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
