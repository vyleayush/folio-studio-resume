'use client';

import { Check } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { RESUME_TEMPLATES } from '@/lib/resume/templates';
import { useResumeStore } from '@/store/resume-store';

export default function TemplatesPage() {
  const router = useRouter();
  const resumes = useResumeStore((s) => s.resumes);
  const activeResumeId = useResumeStore((s) => s.activeResumeId);
  const updateActiveResume = useResumeStore((s) => s.updateActiveResume);

  const active = resumes.find((r) => r.id === activeResumeId) ?? resumes[0];
  const [cat, setCat] = useState('ALL');

  const filtered = cat === 'ALL' ? RESUME_TEMPLATES : RESUME_TEMPLATES.filter((t) => t.category === cat);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">12 Structural Resume Templates</h1>
        <p className="text-xs text-[var(--fs-text-secondary)]">
          Distinct single-column ATS, split-header corporate, academic, and studio layouts — switch without losing content
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5 text-xs">
        {['ALL', 'ATS', 'Modern', 'Technical', 'Creative', 'Academic', 'Global'].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`px-3.5 py-1.5 rounded-full font-medium ${
              cat === c ? 'bg-[var(--fs-accent)] text-white' : 'glass-clear text-[var(--fs-text-secondary)]'
            }`}
          >
            {c === 'ALL' ? 'All Templates (12)' : c}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((tpl) => {
          const isSelected = active?.templateId === tpl.id;
          return (
            <div
              key={tpl.id}
              className={`rounded-2xl bg-[var(--fs-surface)] border p-4 flex flex-col justify-between gap-3 ${
                isSelected ? 'border-[var(--fs-accent)]' : 'border-[var(--fs-border)]'
              }`}
            >
              {/* Miniature Structural Diagram (honest visual layout preview) */}
              <div className="h-32 rounded-xl bg-white border border-neutral-200 p-3 flex flex-col gap-1.5 overflow-hidden text-neutral-800">
                {tpl.layout === 'sidebar-left' ? (
                  <div className="grid grid-cols-[32%_68%] h-full gap-2">
                    <div style={{ backgroundColor: `${tpl.defaultAccent}18` }} className="rounded p-1.5 flex flex-col gap-1">
                      <div style={{ backgroundColor: tpl.defaultAccent }} className="h-2 w-10 rounded-sm" />
                      <div className="h-1 w-8 bg-neutral-300 rounded-sm" />
                      <div className="h-1 w-9 bg-neutral-300 rounded-sm mt-2" />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <div className="h-1.5 w-20 bg-neutral-800 rounded-sm" />
                      <div className="h-1 w-full bg-neutral-300 rounded-sm" />
                      <div className="h-1 w-4/5 bg-neutral-300 rounded-sm" />
                      <div className="h-1.5 w-16 bg-neutral-700 rounded-sm mt-1" />
                      <div className="h-1 w-full bg-neutral-200 rounded-sm" />
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    <div className={`flex ${tpl.layout === 'split-header' ? 'justify-between items-center' : 'flex-col'}`}>
                      <div style={{ backgroundColor: tpl.defaultAccent }} className="h-2.5 w-28 rounded-sm" />
                      <div className="h-1 w-16 bg-neutral-400 rounded-sm" />
                    </div>
                    <div style={{ backgroundColor: tpl.defaultAccent }} className="h-[1px] w-full opacity-50" />
                    <div className="h-1.5 w-16 bg-neutral-700 rounded-sm mt-1" />
                    <div className="h-1 w-full bg-neutral-300 rounded-sm" />
                    <div className="h-1 w-5/6 bg-neutral-300 rounded-sm" />
                    <div className="h-1.5 w-20 bg-neutral-700 rounded-sm mt-1" />
                    <div className="h-1 w-full bg-neutral-200 rounded-sm" />
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold">{tpl.name}</h2>
                  <span className={`text-[10.5px] font-semibold ${tpl.atsRecommended ? 'text-[var(--fs-success)]' : 'text-[var(--fs-text-muted)]'}`}>
                    {tpl.atsRecommended ? 'ATS-Friendly' : 'Design Layout'}
                  </span>
                </div>
                <p className="text-xs text-[var(--fs-text-secondary)] mt-1">{tpl.description}</p>
              </div>

              <button
                type="button"
                onClick={() => {
                  updateActiveResume((cur) => ({
                    ...cur,
                    templateId: tpl.id,
                    style: { ...cur.style, fontFamily: tpl.defaultFont, accentColor: tpl.defaultAccent },
                  }));
                  router.push('/editor');
                }}
                className={`pressable inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold ${
                  isSelected
                    ? 'bg-[var(--fs-success)]/15 text-[var(--fs-success)]'
                    : 'bg-[var(--fs-accent)] text-white'
                }`}
              >
                {isSelected && <Check className="size-3.5" />}
                {isSelected ? 'Applied (Open Editor)' : 'Use Template'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
