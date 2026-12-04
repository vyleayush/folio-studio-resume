'use client';

import { Copy, FilePlus2, FileText, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { analyzeResumeTS } from '@/lib/resume/engines';
import { useResumeStore } from '@/store/resume-store';

export default function MyResumesPage() {
  const router = useRouter();
  const resumes = useResumeStore((s) => s.resumes);
  const activeResumeId = useResumeStore((s) => s.activeResumeId);
  const setActiveResumeId = useResumeStore((s) => s.setActiveResumeId);
  const createResume = useResumeStore((s) => s.createResume);
  const duplicateResume = useResumeStore((s) => s.duplicateResume);
  const deleteResume = useResumeStore((s) => s.deleteResume);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">My Resumes</h1>
          <p className="text-xs text-[var(--fs-text-secondary)]">
            Targeted documents persisted locally in IndexedDB (syncs via Supabase when configured)
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            createResume({ title: 'Targeted Application Resume' });
            router.push('/editor');
          }}
          className="pressable inline-flex items-center gap-1.5 rounded-full bg-[var(--fs-accent)] px-4 py-2 text-xs font-semibold text-white"
        >
          <FilePlus2 className="size-3.5" />
          New Blank Resume
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {resumes.map((r) => {
          const score = analyzeResumeTS(r).overallScore;
          const isCurrent = r.id === activeResumeId;
          return (
            <div
              key={r.id}
              className={`rounded-2xl bg-[var(--fs-surface)] border p-4 flex flex-col justify-between gap-4 ${
                isCurrent ? 'border-[var(--fs-accent)]' : 'border-[var(--fs-border)]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FileText className="size-4 text-[var(--fs-accent)]" />
                    <h2 className="text-sm font-semibold">{r.title}</h2>
                  </div>
                  <span className="tabular-nums text-xs font-semibold text-[var(--fs-accent)]">{score}/100</span>
                </div>
                <p className="text-xs text-[var(--fs-text-secondary)] mt-1">
                  {r.personal.fullName || 'Untitled Candidate'} · {r.templateId}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--fs-border)]">
                <button
                  type="button"
                  onClick={() => {
                    setActiveResumeId(r.id);
                    router.push('/editor');
                  }}
                  className="pressable rounded-full bg-[var(--fs-accent)]/12 text-[var(--fs-accent)] px-3.5 py-1.5 text-xs font-semibold"
                >
                  Open in Editor
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => duplicateResume(r.id)}
                    aria-label="Duplicate resume"
                    className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
                  >
                    <Copy className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={resumes.length <= 1}
                    onClick={() => deleteResume(r.id)}
                    aria-label="Delete resume"
                    className="p-1.5 rounded-lg text-[var(--fs-error)] disabled:opacity-30"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
