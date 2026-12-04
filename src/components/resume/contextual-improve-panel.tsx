'use client';

import { AlertTriangle, Check, Pencil, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { SPRINGS } from '@/lib/motion';
import type { EnhanceSuggestion } from '@/types/resume';

export interface ImproveTarget {
  label: string;
  original: string;
  targetRole: string;
  onAccept: (nextText: string) => void;
}

const IMPROVE_OPTIONS = [
  { id: 'professional', apiMode: 'professional', label: 'Improve writing' },
  { id: 'concise', apiMode: 'concise', label: 'Make concise' },
  { id: 'ats-friendly', apiMode: 'ats-friendly', label: 'Fix grammar' },
  { id: 'achievement-focused', apiMode: 'achievement-focused', label: 'Make professional' },
  { id: 'tailor', apiMode: 'technical', label: 'Tailor to job' },
] as const;

interface ContextualImprovePanelProps {
  target: ImproveTarget | null;
  onClose: () => void;
}

export function ContextualImprovePanel({ target, onClose }: ContextualImprovePanelProps) {
  const reduce = useReducedMotion();
  const [selectedOption, setSelectedOption] = useState<string>('professional');
  const [jobContext, setJobContext] = useState('');
  const [suggestion, setSuggestion] = useState<EnhanceSuggestion | null>(null);
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);

  const runEnhance = async (optionId: string, apiMode: string) => {
    if (!target) return;
    setSelectedOption(optionId);
    setLoading(true);
    setEditing(false);
    try {
      const res = await fetch('/api/enhance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: target.original,
          mode: apiMode,
          targetRole: optionId === 'tailor' && jobContext.trim() ? jobContext.trim() : target.targetRole,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as EnhanceSuggestion;
        setSuggestion(data);
        setDraft(data.suggested);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {target && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-xs p-0 sm:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.97 }}
            transition={SPRINGS.sheet}
            onClick={(e) => e.stopPropagation()}
            className="glass-elevated w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl p-5 flex flex-col gap-4 max-h-[85dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-[var(--fs-accent)]" />
                <div>
                  <h2 className="text-sm font-semibold">Improve writing</h2>
                  <p className="text-[11px] text-[var(--fs-text-secondary)]">{target.label}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close improve panel"
                className="pressable inline-flex size-8 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* 5 Simple Options */}
            <div className="flex flex-wrap gap-1.5">
              {IMPROVE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => void runEnhance(opt.id, opt.apiMode)}
                  disabled={loading}
                  className={`pressable rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    selectedOption === opt.id && suggestion
                      ? 'bg-[var(--fs-accent)] text-white'
                      : 'bg-[var(--fs-surface)] border border-[var(--fs-border)] text-[var(--fs-text)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {selectedOption === 'tailor' && (
              <div className="flex gap-2">
                <input
                  value={jobContext}
                  onChange={(e) => setJobContext(e.target.value)}
                  placeholder="Optional target role or key skills from job post..."
                  className="flex-1 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] px-3 py-2 text-xs outline-none focus:border-[var(--fs-accent)]"
                />
                <button
                  type="button"
                  onClick={() => void runEnhance('tailor', 'technical')}
                  disabled={loading}
                  className="pressable rounded-xl bg-[var(--fs-accent)] px-3.5 py-2 text-xs font-semibold text-white"
                >
                  Apply Role
                </button>
              </div>
            )}

            {/* Original vs Improved Comparison */}
            <div className="flex flex-col gap-3">
              <div className="rounded-2xl bg-[var(--fs-surface)] border border-[var(--fs-border)] p-3.5">
                <span className="text-[11px] font-medium text-[var(--fs-text-secondary)]">Original</span>
                <p className="mt-1 text-xs leading-relaxed text-[var(--fs-text)]">{target.original}</p>
              </div>

              {loading && (
                <div className="rounded-2xl bg-[var(--fs-surface)] border border-[var(--fs-border)] p-4 text-xs text-[var(--fs-text-secondary)]">
                  Refining wording without adding unverified facts...
                </div>
              )}

              {!loading && suggestion && (
                <div className="rounded-2xl bg-[var(--fs-surface)] border border-[var(--fs-accent)]/40 p-3.5 flex flex-col gap-2">
                  <span className="text-[11px] font-medium text-[var(--fs-accent)]">Improved</span>
                  {editing ? (
                    <textarea
                      rows={4}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      aria-label="Edit improved wording"
                      className="w-full rounded-xl border border-[var(--fs-border)] bg-[var(--fs-bg)] p-2.5 text-xs leading-relaxed outline-none focus:border-[var(--fs-accent)]"
                    />
                  ) : (
                    <p className="text-xs leading-relaxed text-[var(--fs-text)]">{draft}</p>
                  )}

                  {suggestion.needsMetricConfirmation && suggestion.metricQuestion && (
                    <div className="flex items-start gap-2 rounded-xl bg-amber-500/10 p-2.5 text-[11px] text-amber-700 dark:text-amber-300">
                      <AlertTriangle className="size-3.5 shrink-0 mt-0.5" />
                      <span>{suggestion.metricQuestion}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 3 Clear Actions */}
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="pressable rounded-full px-4 py-2 text-xs font-medium text-[var(--fs-text-secondary)] hover:bg-black/5 dark:hover:bg-white/10"
              >
                Dismiss
              </button>
              {suggestion && (
                <>
                  <button
                    type="button"
                    onClick={() => setEditing((v) => !v)}
                    className="pressable inline-flex items-center gap-1.5 rounded-full border border-[var(--fs-border)] bg-[var(--fs-surface)] px-4 py-2 text-xs font-medium"
                  >
                    <Pencil className="size-3.5" />
                    {editing ? 'Preview' : 'Edit'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (draft.trim()) {
                        target.onAccept(draft.trim());
                      }
                      onClose();
                    }}
                    className="pressable inline-flex items-center gap-1.5 rounded-full bg-[var(--fs-accent)] px-4 py-2 text-xs font-semibold text-white"
                  >
                    <Check className="size-3.5" />
                    Accept
                  </button>
                </>
              )}
              {!suggestion && !loading && (
                <button
                  type="button"
                  onClick={() => void runEnhance('professional', 'professional')}
                  className="pressable inline-flex items-center gap-1.5 rounded-full bg-[var(--fs-accent)] px-4 py-2 text-xs font-semibold text-white"
                >
                  <Sparkles className="size-3.5" />
                  Generate Suggestion
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
