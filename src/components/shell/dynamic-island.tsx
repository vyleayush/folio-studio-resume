'use client';

import { AlertCircle, CheckCircle2, LoaderCircle, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SPRINGS } from '@/lib/motion';
import { useResumeStore } from '@/store/resume-store';

export function DynamicIsland() {
  const activities = useResumeStore((s) => s.activities);
  const dismiss = useResumeStore((s) => s.dismissActivity);
  const reduce = useReducedMotion();

  if (activities.length === 0) return null;
  const primary = activities[0];

  return (
    <div className="no-print fixed bottom-20 md:bottom-5 right-3 sm:right-5 z-50 pointer-events-none">
      <AnimatePresence>
        <motion.div
          layout={!reduce}
          transition={SPRINGS.island}
          initial={reduce ? { opacity: 0 } : { opacity: 0, transform: 'scale(0.92) translateY(-8px)' }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, transform: 'scale(1) translateY(0px)' }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, transform: 'scale(0.92) translateY(-8px)' }}
          className="pointer-events-auto glass-elevated rounded-full px-4 py-2 flex items-center gap-3 min-w-[230px] max-w-[360px]"
        >
          {primary.status === 'loading' ? (
            <LoaderCircle className="size-4 text-[var(--fs-accent)] animate-spin shrink-0" />
          ) : primary.status === 'success' ? (
            <CheckCircle2 className="size-4 text-[var(--fs-success)] shrink-0" />
          ) : (
            <AlertCircle className="size-4 text-[var(--fs-error)] shrink-0" />
          )}

          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold">{primary.title}</div>
            {primary.detail && <div className="truncate text-[10.5px] text-[var(--fs-text-secondary)]">{primary.detail}</div>}
          </div>

          <button type="button" onClick={() => dismiss(primary.id)} aria-label="Dismiss activity" className="p-1 rounded-full">
            <X className="size-3.5" />
          </button>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
