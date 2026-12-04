'use client';

import { AlertTriangle, Check, RotateCcw, Sparkles, Wand2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useResumeStore } from '@/store/resume-store';
import type { EnhanceSuggestion } from '@/types/resume';

const ENHANCE_MODES = [
  { id: 'achievement-focused', label: 'Achievement-Focused' },
  { id: 'concise', label: 'Concise' },
  { id: 'professional', label: 'Professional' },
  { id: 'technical', label: 'Technical Depth' },
  { id: 'executive', label: 'Executive Tone' },
  { id: 'fresher-friendly', label: 'Fresher Friendly' },
  { id: 'ats-friendly', label: 'ATS Clarity' },
  { id: 'human-written', label: 'Human & Direct' },
];

interface BulletTarget {
  key: string;
  sectionLabel: string;
  original: string;
  apply: (nextText: string) => void;
}

export default function EnhancerPage() {
  const resumes = useResumeStore((s) => s.resumes);
  const activeResumeId = useResumeStore((s) => s.activeResumeId);
  const updateActiveResume = useResumeStore((s) => s.updateActiveResume);
  const saveVersionSnapshot = useResumeStore((s) => s.saveVersionSnapshot);
  const pushActivity = useResumeStore((s) => s.pushActivity);
  const updateActivity = useResumeStore((s) => s.updateActivity);

  const active = useMemo(() => resumes.find((r) => r.id === activeResumeId) ?? resumes[0], [resumes, activeResumeId]);
  const [mode, setMode] = useState('achievement-focused');
  const [suggestions, setSuggestions] = useState<Record<string, EnhanceSuggestion>>({});
  const [customDrafts, setCustomDrafts] = useState<Record<string, string>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [appliedKeys, setAppliedKeys] = useState<Record<string, boolean>>({});

  const targets: BulletTarget[] = useMemo(() => {
    if (!active) return [];
    const list: BulletTarget[] = [];
    if (active.summary.trim()) {
      list.push({
        key: 'summary',
        sectionLabel: 'Professional Summary',
        original: active.summary,
        apply: (nextText) => updateActiveResume((cur) => ({ ...cur, summary: nextText })),
      });
    }
    active.experience.forEach((exp, ei) => {
      exp.bullets.forEach((b, bi) => {
        if (!b.trim()) return;
        list.push({
          key: `exp-${exp.id}-${bi}`,
          sectionLabel: `Experience · ${exp.role || `Role ${ei + 1}`} @ ${exp.company || 'Company'}`,
          original: b,
          apply: (nextText) =>
            updateActiveResume((cur) => ({
              ...cur,
              experience: cur.experience.map((item) =>
                item.id === exp.id
                  ? { ...item, bullets: item.bullets.map((old, idx) => (idx === bi ? nextText : old)) }
                  : item,
              ),
            })),
        });
      });
    });
    active.projects.forEach((proj) => {
      proj.bullets.forEach((b, bi) => {
        if (!b.trim()) return;
        list.push({
          key: `proj-${proj.id}-${bi}`,
          sectionLabel: `Project · ${proj.name || 'Project'}`,
          original: b,
          apply: (nextText) =>
            updateActiveResume((cur) => ({
              ...cur,
              projects: cur.projects.map((item) =>
                item.id === proj.id
                  ? { ...item, bullets: item.bullets.map((old, idx) => (idx === bi ? nextText : old)) }
                  : item,
              ),
            })),
        });
      });
    });
    return list;
  }, [active, updateActiveResume]);

  const requestSuggestion = async (target: BulletTarget) => {
    setBusyKey(target.key);
    try {
      const res = await fetch('/api/enhance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: target.original,
          mode,
          targetRole: active?.targetRole,
        }),
      });
      if (res.ok) {
        const sug = (await res.json()) as EnhanceSuggestion;
        setSuggestions((prev) => ({ ...prev, [target.key]: sug }));
        setCustomDrafts((prev) => ({ ...prev, [target.key]: sug.suggested }));
        setAppliedKeys((prev) => ({ ...prev, [target.key]: false }));
      }
    } finally {
      setBusyKey(null);
    }
  };

  const handleEnhanceAll = async () => {
    const actId = `enh-${Date.now()}`;
    pushActivity({ id: actId, title: `Reviewing ${targets.length} items (${mode})`, status: 'loading' });
    saveVersionSnapshot(`Pre-enhancement (${mode})`, 'manual');
    for (const target of targets.slice(0, 12)) {
      await requestSuggestion(target);
    }
    updateActivity(actId, { title: 'Diff suggestions ready for review', status: 'success' });
  };

  const handleAccept = (target: BulletTarget) => {
    const draft = (customDrafts[target.key] ?? suggestions[target.key]?.suggested ?? '').trim();
    if (!draft) return;
    target.apply(draft);
    setAppliedKeys((prev) => ({ ...prev, [target.key]: true }));
  };

  const handleDismiss = (key: string) => {
    setSuggestions((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  if (!active) return null;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Content Enhancer & Diff Review</h1>
          <p className="text-xs text-[var(--fs-text-secondary)]">
            Every rewrite is shown side-by-side and never applied without explicit approval. Unverified numbers are flagged instead of invented.
          </p>
        </div>

        <button
          type="button"
          onClick={handleEnhanceAll}
          disabled={targets.length === 0 || busyKey !== null}
          className="pressable inline-flex items-center gap-1.5 rounded-full bg-[var(--fs-accent)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
        >
          <Sparkles className="size-3.5" />
          Generate Diff Suggestions
        </button>
      </div>

      {/* Mode Selector */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-2.5">
        <span className="px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--fs-text-tertiary)]">
          Rewrite Mode:
        </span>
        {ENHANCE_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMode(m.id)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
              mode === m.id
                ? 'bg-[var(--fs-accent)] text-white'
                : 'bg-[var(--fs-canvas)] text-[var(--fs-text-secondary)] hover:text-[var(--fs-text-primary)]'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Bullet / Summary Diff Cards */}
      <div className="flex flex-col gap-3">
        {targets.map((target) => {
          const sug = suggestions[target.key];
          const isBusy = busyKey === target.key;
          const isApplied = appliedKeys[target.key];

          return (
            <div
              key={target.key}
              className="rounded-2xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-4 flex flex-col gap-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--fs-accent)]">{target.sectionLabel}</span>
                <button
                  type="button"
                  onClick={() => requestSuggestion(target)}
                  disabled={isBusy}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-1 text-xs font-medium hover:border-[var(--fs-accent)] disabled:opacity-50"
                >
                  <Wand2 className="size-3.5" />
                  {isBusy ? 'Generating...' : sug ? 'Regenerate' : 'Suggest Rewrite'}
                </button>
              </div>

              <div className={`grid gap-3 ${sug ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'}`}>
                <div className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] p-3">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--fs-text-tertiary)]">
                    Current Copy
                  </span>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--fs-text-primary)]">{target.original}</p>
                </div>

                {sug && (
                  <div className="rounded-xl border border-[var(--fs-accent)]/40 bg-[var(--fs-accent)]/5 p-3 flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--fs-accent)]">
                        Proposed Edit ({sug.provider})
                      </span>
                      {isApplied && (
                        <span className="text-[10px] font-semibold text-emerald-500">Applied to Active Resume</span>
                      )}
                    </div>
                    <textarea
                      rows={3}
                      value={customDrafts[target.key] ?? sug.suggested}
                      onChange={(e) => setCustomDrafts((prev) => ({ ...prev, [target.key]: e.target.value }))}
                      aria-label={`Suggested rewrite for ${target.sectionLabel}`}
                      className="w-full rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface)] p-2 text-xs leading-relaxed outline-none focus:border-[var(--fs-accent)]"
                    />
                    <p className="text-[11px] text-[var(--fs-text-secondary)]">{sug.explanation}</p>

                    {sug.needsMetricConfirmation && sug.metricQuestion && (
                      <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2 text-[11px] text-amber-600 dark:text-amber-300">
                        <AlertTriangle className="size-3.5 shrink-0 mt-0.5" />
                        <span>
                          <strong>Verify real impact before adding numbers:</strong> {sug.metricQuestion}
                        </span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleAccept(target)}
                        className="pressable inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <Check className="size-3.5" />
                        Accept & Apply
                      </button>
                      <button
                        type="button"
                        onClick={() => setCustomDrafts((prev) => ({ ...prev, [target.key]: sug.suggested }))}
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--fs-border)] bg-[var(--fs-surface)] px-3 py-1.5 text-xs font-medium"
                      >
                        <RotateCcw className="size-3" />
                        Reset Draft
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDismiss(target.key)}
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--fs-border)] px-3 py-1.5 text-xs text-[var(--fs-text-secondary)]"
                      >
                        <X className="size-3.5" />
                        Reject
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
