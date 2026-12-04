'use client';

import { History, Save } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import Link from 'next/link';
import { SPRINGS } from '@/lib/motion';
import type { ResumeStyle, StructuredResume } from '@/types/resume';

interface AppearancePopoverProps {
  open: boolean;
  resume: StructuredResume;
  onUpdateStyle: (patch: Partial<ResumeStyle>) => void;
  onSaveVersion: () => void;
  onClose: () => void;
}

export function AppearancePopover({
  open,
  resume,
  onUpdateStyle,
  onSaveVersion,
  onClose,
}: AppearancePopoverProps) {
  const reduce = useReducedMotion();
  const s = resume.style;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
          transition={SPRINGS.snappy}
          style={{ transformOrigin: 'top right' }}
          className="absolute right-0 top-12 z-40 w-72 glass-elevated rounded-2xl p-3.5 flex flex-col gap-3 text-xs"
        >
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-[var(--fs-text-secondary)]">Font</span>
              <select
                value={s.fontFamily}
                onChange={(e) => onUpdateStyle({ fontFamily: e.target.value as ResumeStyle['fontFamily'] })}
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] px-2.5 py-1.5 text-xs outline-none"
              >
                <option value="system-sans">Sans</option>
                <option value="serif">Serif</option>
                <option value="mono">Mono</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-[var(--fs-text-secondary)]">Paper</span>
              <select
                value={s.pageSize}
                onChange={(e) => onUpdateStyle({ pageSize: e.target.value as ResumeStyle['pageSize'] })}
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] px-2.5 py-1.5 text-xs outline-none"
              >
                <option value="A4">A4</option>
                <option value="LETTER">US Letter</option>
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <div className="flex justify-between text-[11px] text-[var(--fs-text-secondary)]">
              <span>Font size</span>
              <span className="tabular-nums">{s.fontSizePt} pt</span>
            </div>
            <input
              type="range"
              min={8.5}
              max={12}
              step={0.5}
              value={s.fontSizePt}
              onChange={(e) => onUpdateStyle({ fontSizePt: Number(e.target.value) })}
              className="accent-[var(--fs-accent)]"
            />
          </label>

          <label className="flex flex-col gap-1">
            <div className="flex justify-between text-[11px] text-[var(--fs-text-secondary)]">
              <span>Margins</span>
              <span className="tabular-nums">{s.marginMm} mm</span>
            </div>
            <input
              type="range"
              min={10}
              max={24}
              step={1}
              value={s.marginMm}
              onChange={(e) => onUpdateStyle({ marginMm: Number(e.target.value) })}
              className="accent-[var(--fs-accent)]"
            />
          </label>

          <div className="flex items-center justify-between">
            <span className="text-[11px] text-[var(--fs-text-secondary)]">Accent color</span>
            <input
              type="color"
              value={s.accentColor}
              onChange={(e) => onUpdateStyle({ accentColor: e.target.value })}
              aria-label="Accent color"
              className="h-6 w-10 rounded border border-[var(--fs-border)] bg-transparent cursor-pointer"
            />
          </div>

          <div className="border-t border-[var(--fs-border)] pt-2.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                onSaveVersion();
                onClose();
              }}
              className="pressable inline-flex items-center gap-1.5 rounded-xl bg-[var(--fs-surface)] border border-[var(--fs-border)] px-3 py-1.5 font-medium"
            >
              <Save className="size-3.5" />
              Save Version
            </button>
            <Link
              href="/versions"
              onClick={onClose}
              className="inline-flex items-center gap-1 text-[var(--fs-accent)] font-medium hover:underline"
            >
              <History className="size-3.5" />
              History
            </Link>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
