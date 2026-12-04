'use client';

import { Copy, FilePlus2, FileText, History, RotateCcw, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { SPRINGS } from '@/lib/motion';
import { useResumeStore } from '@/store/resume-store';

export default function MyResumesPage() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const resumes = useResumeStore((s) => s.resumes);
  const versions = useResumeStore((s) => s.versions);
  const setActiveResumeId = useResumeStore((s) => s.setActiveResumeId);
  const duplicateResume = useResumeStore((s) => s.duplicateResume);
  const deleteResume = useResumeStore((s) => s.deleteResume);
  const restoreVersion = useResumeStore((s) => s.restoreVersion);

  const [historyForId, setHistoryForId] = useState<string | null>(null);

  const historyVersions = versions.filter((v) => v.resumeId === historyForId);

  return (
    <div className="max-w-3xl mx-auto pt-4 sm:pt-8 flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My Resumes</h1>
          <p className="text-sm text-[var(--fs-text-secondary)] mt-1">
            Saved locally and ready to edit or export anytime.
          </p>
        </div>

        <Link
          href="/create"
          className="pressable inline-flex items-center gap-1.5 rounded-full bg-[var(--fs-accent)] px-4 py-2 text-xs font-medium text-white"
        >
          <FilePlus2 className="size-3.5" />
          New Resume
        </Link>
      </div>

      <div className="flex flex-col divide-y divide-[var(--fs-border)] rounded-2xl bg-[var(--fs-surface)] overflow-hidden">
        {resumes.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
            <button
              type="button"
              onClick={() => {
                setActiveResumeId(r.id);
                router.push('/editor');
              }}
              className="flex items-center gap-3 text-left min-w-0 flex-1"
            >
              <FileText className="size-4.5 shrink-0 text-[var(--fs-accent)]" />
              <div className="min-w-0">
                <div className="text-sm font-medium truncate">{r.title}</div>
                <div className="text-xs text-[var(--fs-text-secondary)] truncate">
                  {r.personal.fullName || 'Untitled'} · Updated{' '}
                  {new Date(r.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                </div>
              </div>
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setActiveResumeId(r.id);
                  router.push('/editor');
                }}
                className="pressable rounded-full border border-[var(--fs-border)] px-3 py-1 text-xs font-medium hover:border-[var(--fs-accent)]"
              >
                Edit
              </button>
              <button
                type="button"
                aria-label={`Version history for ${r.title}`}
                onClick={() => setHistoryForId(r.id)}
                className="p-2 rounded-full text-[var(--fs-text-secondary)] hover:bg-black/5 dark:hover:bg-white/10"
              >
                <History className="size-3.5" />
              </button>
              <button
                type="button"
                aria-label={`Duplicate ${r.title}`}
                onClick={() => duplicateResume(r.id)}
                className="p-2 rounded-full text-[var(--fs-text-secondary)] hover:bg-black/5 dark:hover:bg-white/10"
              >
                <Copy className="size-3.5" />
              </button>
              {resumes.length > 1 && (
                <button
                  type="button"
                  aria-label={`Delete ${r.title}`}
                  onClick={() => deleteResume(r.id)}
                  className="p-2 rounded-full text-[var(--fs-text-secondary)] hover:text-[var(--fs-error)]"
                >
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Contextual Version History Overlay */}
      <AnimatePresence>
        {historyForId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4"
            onClick={() => setHistoryForId(null)}
          >
            <motion.div
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              transition={SPRINGS.sheet}
              onClick={(e) => e.stopPropagation()}
              className="glass-elevated w-full max-w-md rounded-3xl p-5 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Version History</h2>
                <button
                  type="button"
                  onClick={() => setHistoryForId(null)}
                  className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <X className="size-4" />
                </button>
              </div>
              {historyVersions.length === 0 ? (
                <p className="text-xs text-[var(--fs-text-secondary)] py-6 text-center">
                  No saved snapshots for this resume yet. Save a version from Appearance in the editor.
                </p>
              ) : (
                <div className="flex flex-col gap-2 max-h-80 overflow-y-auto">
                  {historyVersions.map((ver) => (
                    <div
                      key={ver.id}
                      className="flex items-center justify-between rounded-2xl bg-[var(--fs-surface)] px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <div className="font-medium">{ver.label}</div>
                        <div className="text-[11px] text-[var(--fs-text-secondary)]">
                          {new Date(ver.createdAt).toLocaleString()}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveResumeId(ver.resumeId);
                          restoreVersion(ver.id);
                          setHistoryForId(null);
                          router.push('/editor');
                        }}
                        className="pressable inline-flex items-center gap-1 rounded-full bg-[var(--fs-accent)] px-3 py-1 text-white font-medium"
                      >
                        <RotateCcw className="size-3" />
                        Restore
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
