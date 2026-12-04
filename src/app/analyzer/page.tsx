'use client';

import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Download,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import { motion } from 'motion/react';
import Link from 'next/link';
import { useCallback, useMemo, useState } from 'react';
import { SPRINGS } from '@/lib/motion';
import { analyzeResumeTS } from '@/lib/resume/engines';
import { useResumeStore } from '@/store/resume-store';
import type { AnalysisFinding, AnalysisReport } from '@/types/resume';

const DEFAULT_WEIGHTS: Record<string, number> = {
  content: 25,
  experience: 25,
  ats: 20,
  structure: 15,
  language: 10,
  completeness: 5,
};

const SEVERITY_COLORS: Record<AnalysisFinding['severity'], string> = {
  critical: 'text-rose-500 bg-rose-500/10 border-rose-500/30',
  important: 'text-amber-500 bg-amber-500/10 border-amber-500/30',
  recommended: 'text-sky-500 bg-sky-500/10 border-sky-500/30',
  optional: 'text-[var(--fs-text-secondary)] bg-[var(--fs-canvas)] border-[var(--fs-border)]',
};

export default function AnalyzerPage() {
  const resumes = useResumeStore((s) => s.resumes);
  const activeResumeId = useResumeStore((s) => s.activeResumeId);
  const active = useMemo(() => resumes.find((r) => r.id === activeResumeId) ?? resumes[0], [resumes, activeResumeId]);

  const [weights, setWeights] = useState<Record<string, number>>(DEFAULT_WEIGHTS);
  const [severityFilter, setSeverityFilter] = useState<'all' | AnalysisFinding['severity']>('all');
  const [backendResult, setBackendResult] = useState<{ key: string; report: AnalysisReport } | null>(null);
  const [loading, setLoading] = useState(false);

  const normalizedWeights = useMemo(() => {
    const sum = Object.values(weights).reduce((acc, v) => acc + v, 0) || 100;
    return Object.fromEntries(Object.entries(weights).map(([k, v]) => [k, v / sum]));
  }, [weights]);

  const analysisKey = `${active?.id ?? ''}:${active?.updatedAt ?? ''}:${JSON.stringify(weights)}`;

  const liveReport = useMemo(
    () => (active ? analyzeResumeTS(active, normalizedWeights) : null),
    [active, normalizedWeights],
  );

  const report = backendResult?.key === analysisKey ? backendResult.report : liveReport;

  const runServerAnalysis = useCallback(async () => {
    if (!active) return;
    setLoading(true);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resume: active, weights: normalizedWeights }),
      });
      if (res.ok) {
        const data = (await res.json()) as AnalysisReport;
        setBackendResult({ key: analysisKey, report: data });
      }
    } finally {
      setLoading(false);
    }
  }, [active, normalizedWeights, analysisKey]);

  const filteredFindings = useMemo(() => {
    if (!report) return [];
    if (severityFilter === 'all') return report.findings;
    return report.findings.filter((f) => f.severity === severityFilter);
  }, [report, severityFilter]);

  const exportMarkdownReport = () => {
    if (!report || !active) return;
    const lines = [
      `# Resume Analysis Report — ${active.title}`,
      `Candidate: ${active.personal.fullName || 'Untitled'} | Stage: ${report.careerStage}`,
      `Overall Score: ${report.overallScore}/100`,
      '',
      '## Category Breakdown',
      ...Object.entries(report.categoryScores).map(([k, v]) => `- ${k}: ${v}/100`),
      '',
      '## Strengths',
      ...report.strengths.map((s) => `- ${s}`),
      '',
      '## Prioritized Findings',
      ...report.findings.map((f) => `- [${f.severity.toUpperCase()} / ${f.kind}] **${f.title}** (${f.section}): ${f.why} -> Fix: ${f.fix}`),
      '',
      `> ${report.disclaimer}`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(active.personal.fullName || 'resume').replace(/\s+/g, '_')}_Analysis.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!active || !report) return null;

  const categories: { key: keyof AnalysisReport['categoryScores']; label: string }[] = [
    { key: 'content', label: 'Content Quality' },
    { key: 'experience', label: 'Experience Impact' },
    { key: 'ats', label: 'ATS Compatibility' },
    { key: 'structure', label: 'Structure & Format' },
    { key: 'language', label: 'Language & Clarity' },
    { key: 'completeness', label: 'Completeness' },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Deep Resume Analyzer</h1>
          <p className="text-xs text-[var(--fs-text-secondary)]">
            Deterministic rubric scoring for <strong>{active.title}</strong> ({active.careerStage} stage fairness active)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={runServerAnalysis}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--fs-border)] bg-[var(--fs-surface)] px-3.5 py-2 text-xs font-medium hover:border-[var(--fs-accent)]"
          >
            <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Analyzing...' : 'Verify via Engine'}
          </button>
          <button
            type="button"
            onClick={exportMarkdownReport}
            className="pressable inline-flex items-center gap-1.5 rounded-full bg-[var(--fs-accent)] px-4 py-2 text-xs font-semibold text-white"
          >
            <Download className="size-3.5" />
            Export Report (.md)
          </button>
        </div>
      </div>

      {/* Top Score + Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--fs-text-tertiary)]">
              Weighted Overall Score
            </span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-5xl font-bold tracking-tight tabular-nums">{report.overallScore}</span>
              <span className="text-sm text-[var(--fs-text-secondary)]">/ 100</span>
            </div>
            <p className="mt-3 text-xs text-[var(--fs-text-secondary)] leading-relaxed">{report.disclaimer}</p>
          </div>
          <div className="mt-4 flex flex-col gap-1.5 border-t border-[var(--fs-border)] pt-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-500">Observed Strengths</span>
            {report.strengths.map((s) => (
              <div key={s} className="flex items-start gap-1.5 text-xs text-[var(--fs-text-secondary)]">
                <CheckCircle2 className="size-3.5 text-emerald-500 shrink-0 mt-0.5" />
                <span>{s}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 rounded-2xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold">Category Scores & Custom Weights</span>
            <button
              type="button"
              onClick={() => setWeights(DEFAULT_WEIGHTS)}
              className="inline-flex items-center gap-1 text-[11px] text-[var(--fs-accent)] hover:underline"
            >
              <SlidersHorizontal className="size-3" />
              Reset Default Weights
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {categories.map((cat) => {
              const score = report.categoryScores[cat.key];
              const pct = Math.round((normalizedWeights[cat.key] ?? 0) * 100);
              return (
                <div key={cat.key} className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">{cat.label}</span>
                    <span className="tabular-nums font-bold">{score}/100</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--fs-border)]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${score}%` }}
                      transition={SPRINGS.snappy}
                      className={`h-full rounded-full ${
                        score >= 80 ? 'bg-emerald-500' : score >= 60 ? 'bg-[var(--fs-accent)]' : 'bg-amber-500'
                      }`}
                    />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-[var(--fs-text-tertiary)]">
                    <span>Weight ({pct}%)</span>
                    <input
                      type="range"
                      min={0}
                      max={50}
                      value={weights[cat.key] ?? 10}
                      onChange={(e) => setWeights((prev) => ({ ...prev, [cat.key]: Number(e.target.value) }))}
                      aria-label={`${cat.label} weight`}
                      className="w-24 accent-[var(--fs-accent)]"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Findings List */}
      <section className="rounded-2xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-semibold">Actionable Diagnostic Findings ({filteredFindings.length})</h2>
            <p className="text-xs text-[var(--fs-text-secondary)]">
              Distinguishes objective formatting/completeness issues from heuristic recommendations.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'critical', 'important', 'recommended', 'optional'] as const).map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverityFilter(sev)}
                className={`rounded-full border px-3 py-1 text-[11px] font-medium capitalize ${
                  severityFilter === sev
                    ? 'border-[var(--fs-accent)] bg-[var(--fs-accent)] text-white'
                    : 'border-[var(--fs-border)] bg-[var(--fs-canvas)] text-[var(--fs-text-secondary)]'
                }`}
              >
                {sev}
              </button>
            ))}
          </div>
        </div>

        {filteredFindings.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--fs-border)] p-6 text-center text-xs text-[var(--fs-text-secondary)]">
            No findings in this severity tier.
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filteredFindings.map((f) => (
              <div
                key={f.id}
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${SEVERITY_COLORS[f.severity]}`}>
                      {f.severity}
                    </span>
                    <span className="rounded-full border border-[var(--fs-border)] px-2 py-0.5 text-[10px] font-medium text-[var(--fs-text-tertiary)] uppercase">
                      {f.kind} · {f.section}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold mt-1 flex items-center gap-1.5">
                    <AlertTriangle className="size-3.5 text-amber-500 shrink-0" />
                    {f.title}
                  </h3>
                  <p className="text-xs text-[var(--fs-text-secondary)]">{f.why}</p>
                  <p className="text-xs text-[var(--fs-text-primary)] mt-1">
                    <strong>Recommended Fix:</strong> {f.fix}
                  </p>
                </div>

                <Link
                  href="/editor"
                  className="shrink-0 inline-flex items-center gap-1 rounded-full border border-[var(--fs-border)] bg-[var(--fs-surface)] px-3.5 py-2 text-xs font-medium hover:border-[var(--fs-accent)]"
                >
                  Open Editor
                  <ArrowUpRight className="size-3.5" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
