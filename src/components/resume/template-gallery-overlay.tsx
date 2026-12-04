'use client';

import { Check, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { PaperPreview } from '@/components/resume/paper-preview';
import { SPRINGS } from '@/lib/motion';
import { RESUME_TEMPLATES } from '@/lib/resume/templates';
import type { StructuredResume } from '@/types/resume';

const CURATED_IDS = [
  'classic-ats',
  'modern-minimal',
  'corporate-pro',
  'software-dev',
  'creative-pro',
  'student-fresher',
];

const CURATED_DISPLAY: Record<string, string> = {
  'classic-ats': 'Classic',
  'modern-minimal': 'Minimal',
  'corporate-pro': 'Professional',
  'software-dev': 'Modern',
  'creative-pro': 'Creative',
  'student-fresher': 'Student',
};

interface TemplateGalleryOverlayProps {
  open: boolean;
  resume: StructuredResume;
  onSelect: (templateId: string) => void;
  onClose: () => void;
}

export function TemplateGalleryOverlay({ open, resume, onSelect, onClose }: TemplateGalleryOverlayProps) {
  const reduce = useReducedMotion();
  const [showAll, setShowAll] = useState(false);

  const list = showAll ? RESUME_TEMPLATES : RESUME_TEMPLATES.filter((t) => CURATED_IDS.includes(t.id));

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-3 sm:p-6"
          onClick={onClose}
        >
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
            transition={SPRINGS.sheet}
            onClick={(e) => e.stopPropagation()}
            className="glass-elevated w-full max-w-5xl max-h-[88dvh] rounded-3xl flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--fs-border)]">
              <div>
                <h2 className="text-base font-semibold tracking-tight">Choose template</h2>
                <p className="text-xs text-[var(--fs-text-secondary)]">
                  Switching templates preserves all of your resume content.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAll((v) => !v)}
                  className="pressable rounded-full border border-[var(--fs-border)] bg-[var(--fs-surface)] px-3.5 py-1.5 text-xs font-medium"
                >
                  {showAll ? 'Show Curated (6)' : `View All (${RESUME_TEMPLATES.length})`}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close templates"
                  className="pressable inline-flex size-8 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {list.map((tpl) => {
                const isSelected = resume.templateId === tpl.id;
                const displayName = !showAll && CURATED_DISPLAY[tpl.id] ? CURATED_DISPLAY[tpl.id] : tpl.name;
                const previewResume: StructuredResume = {
                  ...resume,
                  templateId: tpl.id,
                  style: {
                    ...resume.style,
                    fontFamily: tpl.defaultFont,
                    accentColor: tpl.defaultAccent,
                  },
                };

                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      onSelect(tpl.id);
                      onClose();
                    }}
                    className={`group text-left rounded-2xl p-2.5 transition-all pressable border ${
                      isSelected
                        ? 'border-[var(--fs-accent)] bg-[var(--fs-accent)]/8'
                        : 'border-[var(--fs-border)] bg-[var(--fs-surface)] hover:border-[var(--fs-text-secondary)]'
                    }`}
                  >
                    {/* Live document preview thumbnail */}
                    <div className="relative h-64 w-full overflow-hidden rounded-xl bg-white border border-neutral-200 pointer-events-none">
                      <div className="origin-top-left scale-[0.34] w-[794px]">
                        <PaperPreview resume={previewResume} zoom={1} />
                      </div>
                      {isSelected && (
                        <span className="absolute top-2.5 right-2.5 inline-flex size-6 items-center justify-center rounded-full bg-[var(--fs-accent)] text-white shadow">
                          <Check className="size-3.5" />
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 px-1 flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{displayName}</span>
                      <span className="text-[11px] text-[var(--fs-text-secondary)]">
                        {tpl.atsRecommended ? 'ATS-safe' : tpl.category}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
