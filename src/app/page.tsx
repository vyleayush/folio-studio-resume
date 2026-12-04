'use client';

import { ArrowRight, FilePlus2, FileSearch, Files, History, Sparkles, Target } from 'lucide-react';
import Link from 'next/link';
import { UploadZone } from '@/components/resume/upload-zone';
import { analyzeResumeTS } from '@/lib/resume/engines';
import { useResumeStore } from '@/store/resume-store';

export default function DashboardPage() {
  const resumes = useResumeStore((s) => s.resumes);
  const activeResumeId = useResumeStore((s) => s.activeResumeId);
  const setActiveResumeId = useResumeStore((s) => s.setActiveResumeId);
  const versions = useResumeStore((s) => s.versions);
  const savedJobs = useResumeStore((s) => s.savedJobs);
  const coverLetters = useResumeStore((s) => s.coverLetters);

  const active = resumes.find((r) => r.id === activeResumeId) ?? resumes[0];
  const score = active ? analyzeResumeTS(active) : null;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Career Document Workspace</h1>
          <p className="text-xs text-[var(--fs-text-secondary)]">
            Create, audit, match, and export structured resumes with zero metric fabrication
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/create" className="pressable inline-flex items-center gap-1.5 rounded-full glass-frosted px-4 py-2 text-xs font-semibold">
            <FilePlus2 className="size-3.5 text-[var(--fs-accent)]" />
            Guided Creator
          </Link>
          <Link href="/editor" className="pressable inline-flex items-center gap-1.5 rounded-full bg-[var(--fs-accent)] px-4 py-2 text-xs font-semibold text-white">
            Open Document Editor
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>

      {/* Upload Dropzone + Active Resume Rubric Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.2fr] gap-4">
        <UploadZone />

        {active && score && (
          <section className="rounded-2xl bg-[var(--fs-surface)] border border-[var(--fs-border)] p-5 flex flex-col justify-between gap-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs text-[var(--fs-text-muted)]">Active Resume Evaluation</div>
                <h2 className="text-base font-semibold mt-0.5">{active.title}</h2>
                <p className="text-xs text-[var(--fs-text-secondary)]">
                  {active.personal.fullName || 'Untitled'} · Stage: {active.careerStage} · {score.findings.length} finding(s)
                </p>
              </div>
              <div className="text-right tabular-nums">
                <div className="text-2xl font-semibold text-[var(--fs-accent)]">{score.overallScore}</div>
                <div className="text-[10.5px] text-[var(--fs-text-muted)]">/ 100 rubric</div>
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-xs tabular-nums">
              {Object.entries(score.categoryScores).map(([k, v]) => (
                <div key={k} className="rounded-xl bg-black/5 dark:bg-white/5 p-2">
                  <div className="text-[10px] uppercase text-[var(--fs-text-muted)]">{k}</div>
                  <div className="font-semibold mt-0.5">{v}</div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <Link href="/analyzer" className="text-xs font-semibold text-[var(--fs-accent)] hover:underline inline-flex items-center gap-1">
                <FileSearch className="size-3.5" />
                Inspect Findings
              </Link>
              <Link href="/enhancer" className="text-xs font-semibold text-[var(--fs-accent)] hover:underline inline-flex items-center gap-1">
                <Sparkles className="size-3.5" />
                Review Improvements
              </Link>
              <Link href="/job-match" className="text-xs font-semibold text-[var(--fs-accent)] hover:underline inline-flex items-center gap-1">
                <Target className="size-3.5" />
                Match Job Description
              </Link>
            </div>
          </section>
        )}
      </div>

      {/* Actual Workspace Counts & Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <section className="rounded-2xl bg-[var(--fs-surface)] border border-[var(--fs-border)] p-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--fs-text-secondary)] flex items-center gap-1.5">
              <Files className="size-3.5 text-[var(--fs-accent)]" />
              Saved Resumes ({resumes.length})
            </h2>
            <Link href="/resumes" className="text-xs text-[var(--fs-accent)] hover:underline">View all</Link>
          </div>
          <div className="divide-y divide-[var(--fs-border)]">
            {resumes.slice(0, 4).map((r) => (
              <div key={r.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold truncate">{r.title}</div>
                  <div className="text-[11px] text-[var(--fs-text-muted)] truncate">{r.templateId}</div>
                </div>
                <Link
                  href="/editor"
                  onClick={() => setActiveResumeId(r.id)}
                  className="text-xs font-semibold text-[var(--fs-accent)] shrink-0 hover:underline"
                >
                  Edit
                </Link>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl bg-[var(--fs-surface)] border border-[var(--fs-border)] p-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--fs-text-secondary)] flex items-center gap-1.5">
              <History className="size-3.5 text-[var(--fs-accent)]" />
              Recent Versions ({versions.length})
            </h2>
            <Link href="/versions" className="text-xs text-[var(--fs-accent)] hover:underline">Compare</Link>
          </div>
          <div className="divide-y divide-[var(--fs-border)]">
            {versions.slice(0, 4).map((v) => (
              <div key={v.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold truncate">{v.label}</div>
                  <div className="text-[11px] text-[var(--fs-text-muted)]">{v.kind}</div>
                </div>
                <span className="tabular-nums font-semibold">{v.score}/100</span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl bg-[var(--fs-surface)] border border-[var(--fs-border)] p-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--fs-text-secondary)] flex items-center gap-1.5">
              <Target className="size-3.5 text-[var(--fs-accent)]" />
              Target Jobs ({savedJobs.length}) & Letters ({coverLetters.length})
            </h2>
            <Link href="/job-match" className="text-xs text-[var(--fs-accent)] hover:underline">Open Matcher</Link>
          </div>
          <div className="divide-y divide-[var(--fs-border)]">
            {savedJobs.slice(0, 3).map((j) => (
              <div key={j.id} className="py-2 text-xs">
                <div className="font-semibold truncate">{j.title}</div>
                <div className="text-[11px] text-[var(--fs-text-muted)] truncate">{j.company}</div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
