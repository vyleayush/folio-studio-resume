'use client';

import { ChevronDown, Download, FileCode, FileText } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { SPRINGS } from '@/lib/motion';
import { downloadDocxClient, downloadPdfClient, downloadTextFormat } from '@/lib/resume/exporters';
import type { StructuredResume } from '@/types/resume';

interface ExportPopoverProps {
  open: boolean;
  resume: StructuredResume;
  onClose: () => void;
  onExported?: (message: string) => void;
}

export function ExportPopover({ open, resume, onClose, onExported }: ExportPopoverProps) {
  const reduce = useReducedMotion();
  const [moreOpen, setMoreOpen] = useState(false);
  const [busy, setBusy] = useState<'pdf' | 'docx' | null>(null);

  const handlePdf = async () => {
    setBusy('pdf');
    try {
      await downloadPdfClient(resume);
      onExported?.('Downloaded PDF');
      onClose();
    } finally {
      setBusy(null);
    }
  };

  const handleDocx = async () => {
    setBusy('docx');
    try {
      await downloadDocxClient(resume);
      onExported?.('Downloaded Word (.docx)');
      onClose();
    } finally {
      setBusy(null);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
          transition={SPRINGS.snappy}
          style={{ transformOrigin: 'top right' }}
          className="absolute right-0 top-12 z-40 w-64 glass-elevated rounded-2xl p-2 flex flex-col gap-1 text-xs"
        >
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void handlePdf()}
            className="pressable flex items-center justify-between rounded-xl px-3 py-2.5 text-left font-medium hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-50"
          >
            <span className="flex items-center gap-2">
              <Download className="size-4 text-[var(--fs-accent)]" />
              {busy === 'pdf' ? 'Preparing PDF...' : 'Download PDF'}
            </span>
            <span className="text-[10px] text-[var(--fs-text-secondary)]">Vector</span>
          </button>

          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void handleDocx()}
            className="pressable flex items-center justify-between rounded-xl px-3 py-2.5 text-left font-medium hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-50"
          >
            <span className="flex items-center gap-2">
              <FileText className="size-4 text-[var(--fs-accent)]" />
              {busy === 'docx' ? 'Preparing Word...' : 'Download Word'}
            </span>
            <span className="text-[10px] text-[var(--fs-text-secondary)]">.docx</span>
          </button>

          <div className="border-t border-[var(--fs-border)] my-0.5" />

          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            className="flex items-center justify-between rounded-xl px-3 py-2 text-left text-[var(--fs-text-secondary)] hover:bg-black/5 dark:hover:bg-white/10"
          >
            <span className="flex items-center gap-2">
              <FileCode className="size-3.5" />
              More formats
            </span>
            <ChevronDown className={`size-3.5 transition-transform ${moreOpen ? 'rotate-180' : ''}`} />
          </button>

          <AnimatePresence>
            {moreOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden flex flex-col gap-0.5 pl-2"
              >
                {(['txt', 'md', 'json'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => {
                      downloadTextFormat(resume, fmt);
                      onExported?.(`Downloaded .${fmt}`);
                      onClose();
                    }}
                    className="rounded-xl px-3 py-1.5 text-left hover:bg-black/5 dark:hover:bg-white/10 uppercase text-[11px] font-medium text-[var(--fs-text-secondary)]"
                  >
                    {fmt === 'txt' ? 'Plain Text (.txt)' : fmt === 'md' ? 'Markdown (.md)' : 'Structured JSON (.json)'}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
