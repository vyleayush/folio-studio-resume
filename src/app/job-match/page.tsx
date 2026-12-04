'use client';

import { BookmarkPlus, Briefcase, CheckCircle2, HelpCircle, SearchCheck, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { matchResumeToJdTS } from '@/lib/resume/engines';
import { useResumeStore } from '@/store/resume-store';
import type { JobMatchReport } from '@/types/resume';

export default function JobMatchPage() {
  const resumes = useResumeStore((s) => s.resumes);
  const activeResumeId = useResumeStore((s) => s.activeResumeId);
  const savedJobs = useResumeStore((s) => s.savedJobs);
  const saveJobDescription = useResumeStore((s) => s.saveJobDescription);
  const deleteJobDescription = useResumeStore((s) => s.deleteJobDescription);

  const active = useMemo(() => resumes.find((r) => r.id === activeResumeId) ?? resumes[0], [resumes, activeResumeId]);

  const [jobTitle, setJobTitle] = useState(savedJobs[0]?.title ?? 'Full Stack Engineer');
  const [company, setCompany] = useState(savedJobs[0]?.company ?? 'Target Company');
  const [jdText, setJdText] = useState(savedJobs[0]?.rawText ?? '');
  const [serverMatch, setServerMatch] = useState<JobMatchReport | null>(null);
  const [loading, setLoading] = useState(false);

  const liveMatch = useMemo(() => {
    if (!active || jdText.trim().length < 15) return null;
    return matchResumeToJdTS(active, jdText);
  }, [active, jdText]);

  const report = serverMatch ?? liveMatch;

  const runServerMatch = async () => {
    if (!active || jdText.trim().length < 15) return;
    setLoading(true);
    try {
      const res = await fetch('/api/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resume: active, jobDescription: jdText }),
      });
      if (res.ok) {
        const data = (await res.json()) as JobMatchReport;
        setServerMatch(data);
      }
    } finally {
      setLoading(false);
    }
  };

  if (!active) return null;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Job Description Matcher</h1>
          <p className="text-xs text-[var(--fs-text-secondary)]">
            Matches <strong>{active.title}</strong> against real job keywords using evidence-only TF-IDF similarity and coverage metrics.
          </p>
        </div>

        <Link
          href="/cover-letter"
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--fs-border)] bg-[var(--fs-surface)] px-4 py-2 text-xs font-medium hover:border-[var(--fs-accent)]"
        >
          Draft Cover Letter for Role
        </Link>
      </div>

      {/* Saved JD Bar */}
      {savedJobs.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--fs-text-tertiary)]">
            Saved JDs:
          </span>
          {savedJobs.map((jd) => (
            <div
              key={jd.id}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--fs-border)] bg-[var(--fs-surface)] pl-3 pr-1.5 py-1 text-xs"
            >
              <button
                type="button"
                onClick={() => {
                  setJobTitle(jd.title);
                  setCompany(jd.company);
                  setJdText(jd.rawText);
                  setServerMatch(null);
                }}
                className="font-medium hover:text-[var(--fs-accent)]"
              >
                {jd.title} · {jd.company}
              </button>
              <button
                type="button"
                aria-label={`Delete saved job ${jd.title}`}
                onClick={() => deleteJobDescription(jd.id)}
                className="rounded-full p-1 text-[var(--fs-text-tertiary)] hover:text-rose-500"
              >
                <Trash2 className="size-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* JD Input */}
        <section className="lg:col-span-5 rounded-2xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-4 flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2.5">
            <input
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="Role Title"
              className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--fs-accent)]"
            />
            <input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Company"
              className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--fs-accent)]"
            />
          </div>

          <textarea
            rows={13}
            value={jdText}
            onChange={(e) => {
              setJdText(e.target.value);
              setServerMatch(null);
            }}
            placeholder="Paste full job description requirements, preferred stack, and responsibilities..."
            className="w-full rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] p-3 text-xs leading-relaxed outline-none focus:border-[var(--fs-accent)]"
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={runServerMatch}
              disabled={loading || jdText.trim().length < 15}
              className="pressable inline-flex items-center gap-1.5 rounded-full bg-[var(--fs-accent)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              <SearchCheck className="size-3.5" />
              {loading ? 'Scoring...' : 'Run Precision Match'}
            </button>

            <button
              type="button"
              onClick={() =>
                jdText.trim().length >= 15 &&
                saveJobDescription({ title: jobTitle || 'Untitled Role', company: company || 'Company', rawText: jdText })
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3.5 py-2 text-xs font-medium"
            >
              <BookmarkPlus className="size-3.5" />
              Save JD
            </button>
          </div>
        </section>

        {/* Match Breakdown */}
        <section className="lg:col-span-7 rounded-2xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 flex flex-col gap-4">
          {!report ? (
            <div className="flex flex-col items-center justify-center py-16 text-center text-xs text-[var(--fs-text-secondary)]">
              <Briefcase className="size-6 mb-2 text-[var(--fs-text-tertiary)]" />
              Paste a job description (at least 15 characters) or select a saved JD to inspect evidence-backed matching.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] p-3">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--fs-text-tertiary)]">
                    Overall Match
                  </span>
                  <p className="mt-1 text-2xl font-bold tabular-nums">{report.overallMatchPct}%</p>
                </div>
                <div className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] p-3">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--fs-text-tertiary)]">
                    Keyword Coverage
                  </span>
                  <p className="mt-1 text-2xl font-bold tabular-nums">{report.requiredSkillCoveragePct}%</p>
                </div>
                <div className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] p-3">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--fs-text-tertiary)]">
                    Text Similarity
                  </span>
                  <p className="mt-1 text-2xl font-bold tabular-nums">{report.semanticSimilarityPct}%</p>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] p-3 text-xs text-[var(--fs-text-secondary)] leading-relaxed">
                {report.experienceRequirementDetected && (
                  <p className="font-semibold text-[var(--fs-text-primary)] mb-1">
                    Experience threshold in JD: {report.experienceRequirementDetected}
                  </p>
                )}
                {report.guidance}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-emerald-500 mb-2">
                    Matched With Resume Evidence ({report.matchedKeywords.length})
                  </h2>
                  <div className="flex flex-col gap-2 max-h-64 overflow-auto pr-1">
                    {report.matchedKeywords.map((m) => (
                      <div key={m.keyword} className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-2.5">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-500">
                          <CheckCircle2 className="size-3.5" />
                          <span>{m.keyword}</span>
                        </div>
                        <p className="mt-1 text-[11px] text-[var(--fs-text-secondary)] line-clamp-2">{m.evidence}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-amber-500 mb-2">
                    Unmatched JD Terms ({report.missingKeywords.length})
                  </h2>
                  <div className="flex flex-wrap gap-1.5">
                    {report.missingKeywords.map((kw) => (
                      <span
                        key={kw}
                        className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-600 dark:text-amber-300"
                      >
                        <HelpCircle className="size-3" />
                        {kw}
                      </span>
                    ))}
                  </div>
                  <p className="mt-3 text-[11px] text-[var(--fs-text-tertiary)] leading-relaxed">
                    Add a missing term only if you actually used it in coursework, projects, or work — otherwise leave it off to stay authentic in interviews.
                  </p>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
