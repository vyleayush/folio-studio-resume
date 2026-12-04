'use client';

import { ArrowRight, ChevronDown, FileCheck2 } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { UploadZone } from '@/components/resume/upload-zone';
import { SPRINGS } from '@/lib/motion';
import { analyzeResumeTS, matchResumeToJdTS } from '@/lib/resume/engines';
import { useResumeStore } from '@/store/resume-store';
import type { AnalysisReport, JobMatchReport } from '@/types/resume';

function sectionToEditorKey(sec: string): string {
  const s = sec.toLowerCase();
  if (s.includes('summary')) return 'summary';
  if (s.includes('exp')) return 'experience';
  if (s.includes('edu')) return 'education';
  if (s.includes('skill')) return 'skills';
  if (s.includes('proj')) return 'projects';
  return 'personal';
}

export default function AnalyzerPage() {
  const reduce = useReducedMotion();
  const resumes = useResumeStore((s) => s.resumes);
  const activeResumeId = useResumeStore((s) => s.activeResumeId);
  const setActiveResumeId = useResumeStore((s) => s.setActiveResumeId);

  const active = useMemo(() => resumes.find((r) => r.id === activeResumeId) ?? resumes[0], [resumes, activeResumeId]);

  const [jobDescription, setJobDescription] = useState('');
  const [hasAnalyzed, setHasAnalyzed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [jobMatch, setJobMatch] = useState<JobMatchReport | null>(null);
  const [openAccordion, setOpenAccordion] = useState<'categories' | 'ats' | 'job' | null>(null);

  const runAnalysisForId = async (targetId?: string) => {
    const targetResume = (targetId ? resumes.find((r) => r.id === targetId) : active) ?? active;
    if (!targetResume) return;
    setLoading(true);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resume: targetResume }),
      });
      const data = res.ok ? ((await res.json()) as AnalysisReport) : analyzeResumeTS(targetResume);
      setReport(data);

      if (jobDescription.trim().length >= 15) {
        const mRes = await fetch('/api/match', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resume: targetResume, jobDescription }),
        });
        const mData = mRes.ok
          ? ((await mRes.json()) as JobMatchReport)
          : matchResumeToJdTS(targetResume, jobDescription);
        setJobMatch(mData);
      } else {
        setJobMatch(null);
      }
      setHasAnalyzed(true);
    } finally {
      setLoading(false);
    }
  };

  if (!active) return null;

  const topFindings = (report?.findings ?? []).slice(0, 5);

  return (
    <div className="max-w-3xl mx-auto pt-4 sm:pt-8 flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Analyze resume</h1>
          <p className="text-sm text-[var(--fs-text-secondary)] mt-1">
            Check clarity, ATS readability, and optional job alignment.
          </p>
        </div>

        {hasAnalyzed && (
          <button
            type="button"
            onClick={() => {
              setHasAnalyzed(false);
              setOpenAccordion(null);
            }}
            className="pressable rounded-full border border-[var(--fs-border)] bg-[var(--fs-surface)] px-4 py-2 text-xs font-medium"
          >
            Analyze another
          </button>
        )}
      </div>

      {!hasAnalyzed ? (
        <motion.div
          key="upload-step"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRINGS.snappy}
          className="flex flex-col gap-5"
        >
          <UploadZone
            onUploaded={(newId) => {
              setActiveResumeId(newId);
              void runAnalysisForId(newId);
            }}
          />

          <div className="rounded-2xl bg-[var(--fs-surface)] p-5 flex flex-col gap-3">
            <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--fs-text-secondary)]">
              Optional job description
              <textarea
                rows={4}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste a job posting here if you want to check skill alignment..."
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-bg)] p-3 text-xs text-[var(--fs-text)] outline-none focus:border-[var(--fs-accent)]"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="text-xs text-[var(--fs-text-secondary)]">
                Or analyze current draft: <strong className="text-[var(--fs-text)]">{active.title}</strong>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={() => void runAnalysisForId()}
                className="pressable inline-flex items-center gap-1.5 rounded-full bg-[var(--fs-accent)] px-5 py-2 text-xs font-medium text-white disabled:opacity-50"
              >
                <FileCheck2 className="size-3.5" />
                {loading ? 'Analyzing...' : 'Analyze Current Resume'}
              </button>
            </div>
          </div>
        </motion.div>
      ) : (
        report && (
          <motion.div
            key="results-step"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRINGS.snappy}
            className="flex flex-col gap-6"
          >
            {/* Overall Result */}
            <section className="rounded-2xl bg-[var(--fs-surface)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs text-[var(--fs-text-secondary)]">{active.title}</div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-4xl font-semibold tabular-nums">{report.overallScore}</span>
                  <span className="text-sm text-[var(--fs-text-secondary)]">/ 100</span>
                </div>
                <p className="mt-2 text-xs text-[var(--fs-text-secondary)] max-w-md leading-relaxed">
                  {report.overallScore >= 85
                    ? 'Strong baseline across structure, clarity, and machine readability.'
                    : 'Several targeted updates below will make this resume clearer and easier to parse.'}
                </p>
              </div>
              <Link
                href="/editor"
                className="pressable shrink-0 inline-flex items-center gap-1.5 rounded-full bg-[var(--fs-accent)] px-5 py-2.5 text-xs font-medium text-white"
              >
                Open in Editor
                <ArrowRight className="size-3.5" />
              </Link>
            </section>

            {/* What needs improvement (Top 3-5) */}
            <section className="flex flex-col gap-3">
              <h2 className="text-sm font-semibold px-1">What needs improvement</h2>
              {topFindings.length === 0 ? (
                <div className="rounded-2xl bg-[var(--fs-surface)] p-5 text-xs text-[var(--fs-text-secondary)]">
                  No major issues found in your current resume.
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {topFindings.map((f) => (
                    <div
                      key={f.id}
                      className="rounded-2xl bg-[var(--fs-surface)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex flex-col gap-1">
                        <div className="text-sm font-medium">{f.title}</div>
                        <p className="text-xs text-[var(--fs-text-secondary)]">{f.why}</p>
                        <p className="text-xs text-[var(--fs-text)] mt-0.5">{f.fix}</p>
                      </div>
                      <Link
                        href={`/editor?section=${sectionToEditorKey(f.section)}`}
                        className="pressable shrink-0 rounded-full border border-[var(--fs-border)] bg-[var(--fs-bg)] px-4 py-1.5 text-xs font-medium hover:border-[var(--fs-accent)]"
                      >
                        Fix
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Expandable Additional Details */}
            <section className="flex flex-col gap-2">
              <h2 className="text-sm font-semibold px-1">Additional details</h2>

              {/* Detailed Scoring Categories */}
              <div className="rounded-2xl bg-[var(--fs-surface)] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenAccordion(openAccordion === 'categories' ? null : 'categories')}
                  className="w-full flex items-center justify-between px-4 py-3 text-left text-sm font-medium"
                >
                  <span>Detailed scoring breakdown</span>
                  <ChevronDown
                    className={`size-4 text-[var(--fs-text-secondary)] transition-transform ${
                      openAccordion === 'categories' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {openAccordion === 'categories' && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={SPRINGS.snappy}
                      className="overflow-hidden border-t border-[var(--fs-border)] px-4 py-3 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs"
                    >
                      {Object.entries(report.categoryScores).map(([key, val]) => (
                        <div key={key} className="flex items-center justify-between">
                          <span className="capitalize text-[var(--fs-text-secondary)]">{key}</span>
                          <span className="font-semibold tabular-nums">{val}/100</span>
                        </div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* ATS Compatibility */}
              <div className="rounded-2xl bg-[var(--fs-surface)] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenAccordion(openAccordion === 'ats' ? null : 'ats')}
                  className="w-full flex items-center justify-between px-4 py-3 text-left text-sm font-medium"
                >
                  <span>ATS compatibility ({report.atsReport.readabilityScore}/100)</span>
                  <ChevronDown
                    className={`size-4 text-[var(--fs-text-secondary)] transition-transform ${
                      openAccordion === 'ats' ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {openAccordion === 'ats' && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={SPRINGS.snappy}
                      className="overflow-hidden border-t border-[var(--fs-border)] px-4 py-3 flex flex-col gap-2 text-xs"
                    >
                      <p className="text-[var(--fs-text-secondary)]">{report.atsReport.disclaimer}</p>
                      {report.atsReport.issues.map((iss) => (
                        <p key={iss} className="text-amber-600 dark:text-amber-400">
                          • {iss}
                        </p>
                      ))}
                      <pre className="max-h-48 overflow-auto rounded-xl bg-[var(--fs-bg)] p-3 font-mono text-[11px] whitespace-pre-wrap text-[var(--fs-text-secondary)]">
                        {report.atsReport.plainTextPreview}
                      </pre>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Job Match (when provided) */}
              {jobMatch && (
                <div className="rounded-2xl bg-[var(--fs-surface)] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenAccordion(openAccordion === 'job' ? null : 'job')}
                    className="w-full flex items-center justify-between px-4 py-3 text-left text-sm font-medium"
                  >
                    <span>Job description alignment (Estimated {jobMatch.overallMatchPct}%)</span>
                    <ChevronDown
                      className={`size-4 text-[var(--fs-text-secondary)] transition-transform ${
                        openAccordion === 'job' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {openAccordion === 'job' && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={SPRINGS.snappy}
                        className="overflow-hidden border-t border-[var(--fs-border)] px-4 py-3 flex flex-col gap-3 text-xs"
                      >
                        <div>
                          <div className="font-medium mb-1">Relevant skills found</div>
                          <p className="text-[var(--fs-text-secondary)]">
                            {jobMatch.matchedKeywords.map((m) => m.keyword).join(', ') || 'None detected yet'}
                          </p>
                        </div>
                        <div>
                          <div className="font-medium mb-1">Missing or unverified requirements</div>
                          <p className="text-[var(--fs-text-secondary)]">
                            {jobMatch.missingKeywords.join(', ') || 'None missing'}
                          </p>
                        </div>
                        <p className="text-[var(--fs-text-secondary)]">{jobMatch.guidance}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </section>
          </motion.div>
        )
      )}
    </div>
  );
}
