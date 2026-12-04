'use client';

import { ArrowRight, FilePlus2, FileSearch, FileText, Sparkles } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SPRINGS } from '@/lib/motion';
import { useResumeStore } from '@/store/resume-store';

const ACTIONS = [
  {
    href: '/create',
    title: 'Create a resume',
    description: 'Start from scratch or import an existing document.',
    icon: FilePlus2,
  },
  {
    href: '/analyzer',
    title: 'Analyze my resume',
    description: 'Review clarity, ATS parsing, and job alignment.',
    icon: FileSearch,
  },
  {
    href: '/editor',
    title: 'Improve my resume',
    description: 'Edit sections and refine wording with live preview.',
    icon: Sparkles,
  },
];

export default function HomePage() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const resumes = useResumeStore((s) => s.resumes);
  const setActiveResumeId = useResumeStore((s) => s.setActiveResumeId);

  const recentResumes = resumes.slice(0, 4);

  return (
    <div className="max-w-2xl mx-auto pt-8 sm:pt-14 flex flex-col gap-10">
      <section className="flex flex-col gap-6">
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--fs-text)]">
          Your next resume.
        </h1>

        <div className="flex flex-col gap-2.5">
          {ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.href}
                href={action.href}
                className="group pressable flex items-center justify-between gap-4 rounded-2xl bg-[var(--fs-surface)] px-4 py-3.5 transition-colors hover:bg-[var(--fs-elevated)]"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-[var(--fs-accent)]/10 text-[var(--fs-accent)]">
                    <Icon className="size-4.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[var(--fs-text)]">{action.title}</div>
                    <div className="text-xs text-[var(--fs-text-secondary)] truncate">{action.description}</div>
                  </div>
                </div>
                <ArrowRight className="size-4 shrink-0 text-[var(--fs-text-secondary)] transition-transform group-hover:translate-x-0.5" />
              </Link>
            );
          })}
        </div>
      </section>

      {recentResumes.length > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-medium text-[var(--fs-text-secondary)]">Recently edited</h2>
            <Link href="/resumes" className="text-xs text-[var(--fs-accent)] hover:underline">
              View all
            </Link>
          </div>

          <div className="flex flex-col divide-y divide-[var(--fs-border)] rounded-2xl bg-[var(--fs-surface)] overflow-hidden">
            {recentResumes.map((r) => (
              <motion.button
                key={r.id}
                type="button"
                whileTap={reduce ? undefined : { scale: 0.99 }}
                transition={SPRINGS.snappy}
                onClick={() => {
                  setActiveResumeId(r.id);
                  router.push('/editor');
                }}
                className="flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="size-4 shrink-0 text-[var(--fs-text-secondary)]" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{r.title}</div>
                    <div className="text-xs text-[var(--fs-text-secondary)] truncate">
                      {r.personal.fullName || 'Untitled'}
                    </div>
                  </div>
                </div>
                <span className="text-xs text-[var(--fs-text-secondary)] shrink-0">
                  {new Date(r.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                </span>
              </motion.button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
