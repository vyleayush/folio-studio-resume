'use client';

import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Download,
  Eye,
  EyeOff,
  LayoutTemplate,
  Plus,
  Redo2,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AppearancePopover } from '@/components/resume/appearance-popover';
import { ContextualImprovePanel, type ImproveTarget } from '@/components/resume/contextual-improve-panel';
import { ExportPopover } from '@/components/resume/export-popover';
import { PaperPreview } from '@/components/resume/paper-preview';
import { TemplateGalleryOverlay } from '@/components/resume/template-gallery-overlay';
import { SPRINGS } from '@/lib/motion';
import { getTemplateSpec } from '@/lib/resume/templates';
import { useResumeStore } from '@/store/resume-store';

type SectionId =
  | 'personal'
  | 'summary'
  | 'experience'
  | 'education'
  | 'skills'
  | 'projects'
  | 'certifications'
  | 'achievements'
  | 'languages'
  | 'publications'
  | 'volunteer';

const CORE_SECTIONS: SectionId[] = ['personal', 'summary', 'experience', 'education', 'skills', 'projects'];
const OPTIONAL_SECTIONS: { id: SectionId; label: string }[] = [
  { id: 'certifications', label: 'Certifications' },
  { id: 'achievements', label: 'Achievements' },
  { id: 'languages', label: 'Languages' },
  { id: 'publications', label: 'Publications' },
  { id: 'volunteer', label: 'Volunteer' },
];

const SECTION_LABELS: Record<SectionId, string> = {
  personal: 'Personal details',
  summary: 'Summary',
  experience: 'Experience',
  education: 'Education',
  skills: 'Skills',
  projects: 'Projects',
  certifications: 'Certifications',
  achievements: 'Achievements',
  languages: 'Languages',
  publications: 'Publications',
  volunteer: 'Volunteer',
};

function EditorWorkspace() {
  const searchParams = useSearchParams();
  const requestedSection = searchParams.get('section') as SectionId | null;

  const reduce = useReducedMotion();
  const resumes = useResumeStore((s) => s.resumes);
  const activeResumeId = useResumeStore((s) => s.activeResumeId);
  const undoStack = useResumeStore((s) => s.undoStack);
  const redoStack = useResumeStore((s) => s.redoStack);
  const autosaveLabel = useResumeStore((s) => s.autosaveLabel);

  const updateActiveResume = useResumeStore((s) => s.updateActiveResume);
  const undoActiveResume = useResumeStore((s) => s.undoActiveResume);
  const redoActiveResume = useResumeStore((s) => s.redoActiveResume);
  const saveVersionSnapshot = useResumeStore((s) => s.saveVersionSnapshot);

  const resume = useMemo(() => resumes.find((r) => r.id === activeResumeId) ?? resumes[0], [resumes, activeResumeId]);

  const [expandedSection, setExpandedSection] = useState<SectionId>(requestedSection || 'personal');
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit');
  const [zoom, setZoom] = useState(0.9);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [addSectionOpen, setAddSectionOpen] = useState(false);
  const [improveTarget, setImproveTarget] = useState<ImproveTarget | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const toolbarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setAppearanceOpen(false);
        setExportOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, []);

  if (!resume) return null;

  const flashNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 2200);
  };

  const activeExtraSections = OPTIONAL_SECTIONS.filter((opt) => {
    const arr = resume[opt.id as keyof typeof resume];
    const inOrder = resume.sectionOrder.includes(opt.id);
    return (Array.isArray(arr) && arr.length > 0) || inOrder;
  }).map((o) => o.id);

  const visibleSectionList: SectionId[] = [
    'personal',
    ...((resume.sectionOrder.filter((s) => s !== 'personal') as SectionId[]) || []),
  ];

  // Ensure core sections appear even if omitted from legacy sectionOrder
  CORE_SECTIONS.forEach((sec) => {
    if (!visibleSectionList.includes(sec)) visibleSectionList.push(sec);
  });
  activeExtraSections.forEach((sec) => {
    if (!visibleSectionList.includes(sec)) visibleSectionList.push(sec);
  });

  const moveSection = (sec: SectionId, dir: -1 | 1) => {
    if (sec === 'personal') return;
    updateActiveResume((cur) => {
      const order = cur.sectionOrder.filter((x) => x !== 'personal');
      const idx = order.indexOf(sec);
      const next = idx + dir;
      if (idx < 0 || next < 0 || next >= order.length) return cur;
      const copy = [...order];
      [copy[idx], copy[next]] = [copy[next], copy[idx]];
      return { ...cur, sectionOrder: copy };
    });
  };

  const toggleHideSection = (sec: SectionId) => {
    if (sec === 'personal') return;
    updateActiveResume((cur) => {
      const hidden = cur.hiddenSections.includes(sec)
        ? cur.hiddenSections.filter((x) => x !== sec)
        : [...cur.hiddenSections, sec];
      return { ...cur, hiddenSections: hidden };
    });
  };

  const availableOptionalToAdd = OPTIONAL_SECTIONS.filter((o) => !visibleSectionList.includes(o.id));

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-5">
      {/* Floating Liquid Glass Toolbar (5 Controls Only) */}
      <div
        ref={toolbarRef}
        className="no-print relative glass-frosted rounded-2xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2 min-w-0">
          <input
            type="text"
            aria-label="Resume title"
            value={resume.title}
            onChange={(e) => updateActiveResume((cur) => ({ ...cur, title: e.target.value }), false)}
            className="bg-transparent text-sm font-medium outline-none border-b border-transparent focus:border-[var(--fs-accent)] px-1 py-0.5 w-40 sm:w-56 truncate"
          />
          <span className="hidden sm:inline text-[11px] text-[var(--fs-text-secondary)]">{autosaveLabel}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={undoActiveResume}
            disabled={!undoStack.length}
            aria-label="Undo"
            className="pressable inline-flex size-8 items-center justify-center rounded-xl hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-30"
          >
            <Undo2 className="size-4" />
          </button>
          <button
            type="button"
            onClick={redoActiveResume}
            disabled={!redoStack.length}
            aria-label="Redo"
            className="pressable inline-flex size-8 items-center justify-center rounded-xl hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-30"
          >
            <Redo2 className="size-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setAppearanceOpen(false);
              setExportOpen(false);
              setTemplatesOpen(true);
            }}
            className="pressable inline-flex items-center gap-1.5 rounded-full bg-[var(--fs-surface)] border border-[var(--fs-border)] px-3 py-1.5 text-xs font-medium"
          >
            <LayoutTemplate className="size-3.5" />
            <span className="hidden sm:inline">Templates</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setExportOpen(false);
              setAppearanceOpen((v) => !v);
            }}
            className="pressable inline-flex items-center gap-1.5 rounded-full bg-[var(--fs-surface)] border border-[var(--fs-border)] px-3 py-1.5 text-xs font-medium"
          >
            <SlidersHorizontal className="size-3.5" />
            <span className="hidden sm:inline">Appearance</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAppearanceOpen(false);
              setExportOpen((v) => !v);
            }}
            className="pressable inline-flex items-center gap-1.5 rounded-full bg-[var(--fs-accent)] px-3.5 py-1.5 text-xs font-medium text-white"
          >
            <Download className="size-3.5" />
            <span>Export</span>
          </button>
        </div>

        <AppearancePopover
          open={appearanceOpen}
          resume={resume}
          onClose={() => setAppearanceOpen(false)}
          onUpdateStyle={(patch) => updateActiveResume((cur) => ({ ...cur, style: { ...cur.style, ...patch } }))}
          onSaveVersion={() => {
            saveVersionSnapshot(`Saved ${new Date().toLocaleTimeString()}`, 'manual');
            flashNotice('Saved version snapshot');
          }}
        />

        <ExportPopover
          open={exportOpen}
          resume={resume}
          onClose={() => setExportOpen(false)}
          onExported={flashNotice}
        />
      </div>

      {notice && <div className="no-print text-xs text-[var(--fs-success)] px-1">{notice}</div>}

      {/* Mobile Edit / Preview Segmented Control */}
      <div className="no-print lg:hidden grid grid-cols-2 rounded-2xl bg-[var(--fs-surface)] p-1">
        {(['edit', 'preview'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setMobileTab(tab)}
            className={`relative py-2 rounded-xl text-xs font-medium capitalize ${
              mobileTab === tab ? 'text-[var(--fs-text)]' : 'text-[var(--fs-text-secondary)]'
            }`}
          >
            {mobileTab === tab && (
              <motion.span
                layoutId={reduce ? undefined : 'mobile-editor-seg'}
                transition={SPRINGS.navIndicator}
                className="absolute inset-0 rounded-xl bg-[var(--fs-bg)] shadow-xs"
              />
            )}
            <span className="relative z-10">{tab === 'edit' ? 'Edit' : 'Preview'}</span>
          </button>
        ))}
      </div>

      {/* Focused Two-Panel Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-[430px_1fr] gap-6 items-start">
        {/* LEFT PANEL — Collapsible Section Accordion */}
        <section className={`no-print flex flex-col gap-2 ${mobileTab === 'preview' ? 'hidden lg:flex' : 'flex'}`}>
          {visibleSectionList.map((secId) => {
            const isOpen = expandedSection === secId;
            const isHidden = resume.hiddenSections.includes(secId);

            return (
              <div key={secId} className="rounded-2xl bg-[var(--fs-surface)] overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setExpandedSection(isOpen ? 'personal' : secId)}
                    className="flex-1 flex items-center justify-between text-left"
                  >
                    <span className={`text-sm font-medium ${isHidden ? 'opacity-45 line-through' : ''}`}>
                      {SECTION_LABELS[secId]}
                    </span>
                    <ChevronDown
                      className={`size-4 text-[var(--fs-text-secondary)] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {secId !== 'personal' && isOpen && (
                    <div className="flex items-center gap-0.5 ml-2">
                      <button
                        type="button"
                        aria-label={`Move ${SECTION_LABELS[secId]} up`}
                        onClick={() => moveSection(secId, -1)}
                        className="p-1 rounded-lg text-[var(--fs-text-secondary)] hover:bg-black/5 dark:hover:bg-white/10"
                      >
                        <ArrowUp className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${SECTION_LABELS[secId]} down`}
                        onClick={() => moveSection(secId, 1)}
                        className="p-1 rounded-lg text-[var(--fs-text-secondary)] hover:bg-black/5 dark:hover:bg-white/10"
                      >
                        <ArrowDown className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={isHidden ? `Show ${SECTION_LABELS[secId]}` : `Hide ${SECTION_LABELS[secId]}`}
                        onClick={() => toggleHideSection(secId)}
                        className="p-1 rounded-lg text-[var(--fs-text-secondary)] hover:bg-black/5 dark:hover:bg-white/10"
                      >
                        {isHidden ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                      </button>
                    </div>
                  )}
                </div>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                      animate={reduce ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
                      exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                      transition={SPRINGS.snappy}
                      className="overflow-hidden"
                    >
                      <div className="px-4 pb-4 pt-1 border-t border-[var(--fs-border)] flex flex-col gap-3">
                        {secId === 'personal' && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                            {(
                              [
                                ['fullName', 'Full name', 'Aarav Sharma'],
                                ['headline', 'Headline', 'Software Engineer'],
                                ['email', 'Email', 'name@example.com'],
                                ['phone', 'Phone', '+91 98765 43210'],
                                ['location', 'Location', 'Bengaluru, India'],
                                ['linkedin', 'LinkedIn', 'linkedin.com/in/username'],
                                ['github', 'GitHub', 'github.com/username'],
                                ['portfolio', 'Website', 'domain.com'],
                              ] as const
                            ).map(([field, label, placeholder]) => (
                              <label key={field} className="flex flex-col gap-1 text-xs text-[var(--fs-text-secondary)]">
                                {label}
                                <input
                                  value={resume.personal[field]}
                                  onChange={(e) =>
                                    updateActiveResume(
                                      (cur) => ({ ...cur, personal: { ...cur.personal, [field]: e.target.value } }),
                                      false,
                                    )
                                  }
                                  placeholder={placeholder}
                                  className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-bg)] px-3 py-2 text-xs text-[var(--fs-text)] outline-none focus:border-[var(--fs-accent)]"
                                />
                              </label>
                            ))}
                          </div>
                        )}

                        {secId === 'summary' && (
                          <div className="flex flex-col gap-2 pt-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-[var(--fs-text-secondary)]">Overview paragraph</span>
                              {resume.summary.trim().length > 10 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setImproveTarget({
                                      label: 'Summary',
                                      original: resume.summary,
                                      targetRole: resume.targetRole,
                                      onAccept: (next) => updateActiveResume((cur) => ({ ...cur, summary: next })),
                                    })
                                  }
                                  className="pressable inline-flex items-center gap-1 rounded-full bg-[var(--fs-accent)]/10 px-2.5 py-1 text-[11px] font-medium text-[var(--fs-accent)]"
                                >
                                  <Sparkles className="size-3" />
                                  Improve
                                </button>
                              )}
                            </div>
                            <textarea
                              rows={4}
                              value={resume.summary}
                              onChange={(e) => updateActiveResume((cur) => ({ ...cur, summary: e.target.value }), false)}
                              placeholder="Summarize your core background, domain, and strengths..."
                              className="w-full rounded-xl border border-[var(--fs-border)] bg-[var(--fs-bg)] p-3 text-xs leading-relaxed text-[var(--fs-text)] outline-none focus:border-[var(--fs-accent)]"
                            />
                          </div>
                        )}

                        {secId === 'experience' && (
                          <div className="flex flex-col gap-3 pt-2">
                            {resume.experience.map((exp, idx) => (
                              <div key={exp.id} className="rounded-xl bg-[var(--fs-bg)] p-3 flex flex-col gap-2.5">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-medium">{exp.role || `Role ${idx + 1}`}</span>
                                  <button
                                    type="button"
                                    aria-label="Remove role"
                                    onClick={() =>
                                      updateActiveResume((cur) => ({
                                        ...cur,
                                        experience: cur.experience.filter((item) => item.id !== exp.id),
                                      }))
                                    }
                                    className="text-[var(--fs-text-secondary)] hover:text-[var(--fs-error)]"
                                  >
                                    <Trash2 className="size-3.5" />
                                  </button>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                  <input
                                    value={exp.role}
                                    placeholder="Role title"
                                    onChange={(e) =>
                                      updateActiveResume(
                                        (cur) => ({
                                          ...cur,
                                          experience: cur.experience.map((it) =>
                                            it.id === exp.id ? { ...it, role: e.target.value } : it,
                                          ),
                                        }),
                                        false,
                                      )
                                    }
                                    className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface)] px-2.5 py-1.5 text-xs outline-none focus:border-[var(--fs-accent)]"
                                  />
                                  <input
                                    value={exp.company}
                                    placeholder="Company"
                                    onChange={(e) =>
                                      updateActiveResume(
                                        (cur) => ({
                                          ...cur,
                                          experience: cur.experience.map((it) =>
                                            it.id === exp.id ? { ...it, company: e.target.value } : it,
                                          ),
                                        }),
                                        false,
                                      )
                                    }
                                    className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface)] px-2.5 py-1.5 text-xs outline-none focus:border-[var(--fs-accent)]"
                                  />
                                  <input
                                    value={exp.startDate}
                                    placeholder="Start date"
                                    onChange={(e) =>
                                      updateActiveResume(
                                        (cur) => ({
                                          ...cur,
                                          experience: cur.experience.map((it) =>
                                            it.id === exp.id ? { ...it, startDate: e.target.value } : it,
                                          ),
                                        }),
                                        false,
                                      )
                                    }
                                    className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface)] px-2.5 py-1.5 text-xs outline-none focus:border-[var(--fs-accent)]"
                                  />
                                  <input
                                    value={exp.endDate}
                                    placeholder="End date"
                                    onChange={(e) =>
                                      updateActiveResume(
                                        (cur) => ({
                                          ...cur,
                                          experience: cur.experience.map((it) =>
                                            it.id === exp.id ? { ...it, endDate: e.target.value } : it,
                                          ),
                                        }),
                                        false,
                                      )
                                    }
                                    className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface)] px-2.5 py-1.5 text-xs outline-none focus:border-[var(--fs-accent)]"
                                  />
                                </div>

                                <div className="flex items-center justify-between pt-1">
                                  <span className="text-[11px] text-[var(--fs-text-secondary)]">
                                    Highlights (one per line)
                                  </span>
                                  {exp.bullets.join(' ').trim().length > 10 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setImproveTarget({
                                          label: `${exp.role || 'Experience'} bullet`,
                                          original: exp.bullets[0] || exp.bullets.join('\n'),
                                          targetRole: resume.targetRole,
                                          onAccept: (next) =>
                                            updateActiveResume((cur) => ({
                                              ...cur,
                                              experience: cur.experience.map((it) =>
                                                it.id === exp.id
                                                  ? { ...it, bullets: [next, ...it.bullets.slice(1)] }
                                                  : it,
                                              ),
                                            })),
                                        })
                                      }
                                      className="pressable inline-flex items-center gap-1 rounded-full bg-[var(--fs-accent)]/10 px-2.5 py-0.5 text-[11px] font-medium text-[var(--fs-accent)]"
                                    >
                                      <Sparkles className="size-3" />
                                      Improve
                                    </button>
                                  )}
                                </div>
                                <textarea
                                  rows={3}
                                  value={exp.bullets.join('\n')}
                                  onChange={(e) =>
                                    updateActiveResume(
                                      (cur) => ({
                                        ...cur,
                                        experience: cur.experience.map((it) =>
                                          it.id === exp.id ? { ...it, bullets: e.target.value.split('\n') } : it,
                                        ),
                                      }),
                                      false,
                                    )
                                  }
                                  placeholder="Describe what you built and shipped..."
                                  className="w-full rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface)] p-2.5 text-xs leading-relaxed outline-none focus:border-[var(--fs-accent)]"
                                />
                              </div>
                            ))}

                            <button
                              type="button"
                              onClick={() =>
                                updateActiveResume((cur) => ({
                                  ...cur,
                                  experience: [
                                    ...cur.experience,
                                    {
                                      id: `exp-${Date.now()}`,
                                      role: '',
                                      company: '',
                                      location: '',
                                      startDate: '',
                                      endDate: 'Present',
                                      current: true,
                                      bullets: [''],
                                    },
                                  ],
                                }))
                              }
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fs-accent)] py-1"
                            >
                              <Plus className="size-3.5" />
                              Add role
                            </button>
                          </div>
                        )}

                        {secId === 'education' && (
                          <div className="flex flex-col gap-3 pt-2">
                            {resume.education.map((edu, idx) => (
                              <div key={edu.id} className="rounded-xl bg-[var(--fs-bg)] p-3 flex flex-col gap-2">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-medium">{edu.degree || `Education ${idx + 1}`}</span>
                                  <button
                                    type="button"
                                    aria-label="Remove education"
                                    onClick={() =>
                                      updateActiveResume((cur) => ({
                                        ...cur,
                                        education: cur.education.filter((item) => item.id !== edu.id),
                                      }))
                                    }
                                    className="text-[var(--fs-text-secondary)] hover:text-[var(--fs-error)]"
                                  >
                                    <Trash2 className="size-3.5" />
                                  </button>
                                </div>
                                <input
                                  value={edu.degree}
                                  placeholder="Degree / Program"
                                  onChange={(e) =>
                                    updateActiveResume(
                                      (cur) => ({
                                        ...cur,
                                        education: cur.education.map((it) =>
                                          it.id === edu.id ? { ...it, degree: e.target.value } : it,
                                        ),
                                      }),
                                      false,
                                    )
                                  }
                                  className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface)] px-2.5 py-1.5 text-xs outline-none focus:border-[var(--fs-accent)]"
                                />
                                <input
                                  value={edu.institution}
                                  placeholder="School or University"
                                  onChange={(e) =>
                                    updateActiveResume(
                                      (cur) => ({
                                        ...cur,
                                        education: cur.education.map((it) =>
                                          it.id === edu.id ? { ...it, institution: e.target.value } : it,
                                        ),
                                      }),
                                      false,
                                    )
                                  }
                                  className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface)] px-2.5 py-1.5 text-xs outline-none focus:border-[var(--fs-accent)]"
                                />
                                <div className="grid grid-cols-2 gap-2">
                                  <input
                                    value={edu.graduationDate}
                                    placeholder="Graduation year"
                                    onChange={(e) =>
                                      updateActiveResume(
                                        (cur) => ({
                                          ...cur,
                                          education: cur.education.map((it) =>
                                            it.id === edu.id ? { ...it, graduationDate: e.target.value } : it,
                                          ),
                                        }),
                                        false,
                                      )
                                    }
                                    className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface)] px-2.5 py-1.5 text-xs outline-none focus:border-[var(--fs-accent)]"
                                  />
                                  <input
                                    value={edu.score}
                                    placeholder="GPA (optional)"
                                    onChange={(e) =>
                                      updateActiveResume(
                                        (cur) => ({
                                          ...cur,
                                          education: cur.education.map((it) =>
                                            it.id === edu.id ? { ...it, score: e.target.value } : it,
                                          ),
                                        }),
                                        false,
                                      )
                                    }
                                    className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface)] px-2.5 py-1.5 text-xs outline-none focus:border-[var(--fs-accent)]"
                                  />
                                </div>
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() =>
                                updateActiveResume((cur) => ({
                                  ...cur,
                                  education: [
                                    ...cur.education,
                                    {
                                      id: `edu-${Date.now()}`,
                                      degree: '',
                                      institution: '',
                                      location: '',
                                      graduationDate: '',
                                      score: '',
                                      coursework: '',
                                    },
                                  ],
                                }))
                              }
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fs-accent)] py-1"
                            >
                              <Plus className="size-3.5" />
                              Add education
                            </button>
                          </div>
                        )}

                        {secId === 'skills' && (
                          <div className="flex flex-col gap-3 pt-2">
                            <label className="flex flex-col gap-1 text-xs text-[var(--fs-text-secondary)]">
                              Technical & core skills (comma separated)
                              <textarea
                                rows={3}
                                value={resume.technicalSkills.join(', ')}
                                onChange={(e) =>
                                  updateActiveResume(
                                    (cur) => ({
                                      ...cur,
                                      technicalSkills: e.target.value
                                        .split(',')
                                        .map((x) => x.trim())
                                        .filter(Boolean),
                                    }),
                                    false,
                                  )
                                }
                                placeholder="TypeScript, React, Python, PostgreSQL"
                                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-bg)] p-2.5 text-xs text-[var(--fs-text)] outline-none focus:border-[var(--fs-accent)]"
                              />
                            </label>
                          </div>
                        )}

                        {secId === 'projects' && (
                          <div className="flex flex-col gap-3 pt-2">
                            {resume.projects.map((proj, idx) => (
                              <div key={proj.id} className="rounded-xl bg-[var(--fs-bg)] p-3 flex flex-col gap-2">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-medium">{proj.name || `Project ${idx + 1}`}</span>
                                  <button
                                    type="button"
                                    aria-label="Remove project"
                                    onClick={() =>
                                      updateActiveResume((cur) => ({
                                        ...cur,
                                        projects: cur.projects.filter((item) => item.id !== proj.id),
                                      }))
                                    }
                                    className="text-[var(--fs-text-secondary)] hover:text-[var(--fs-error)]"
                                  >
                                    <Trash2 className="size-3.5" />
                                  </button>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                  <input
                                    value={proj.name}
                                    placeholder="Project name"
                                    onChange={(e) =>
                                      updateActiveResume(
                                        (cur) => ({
                                          ...cur,
                                          projects: cur.projects.map((it) =>
                                            it.id === proj.id ? { ...it, name: e.target.value } : it,
                                          ),
                                        }),
                                        false,
                                      )
                                    }
                                    className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface)] px-2.5 py-1.5 text-xs outline-none focus:border-[var(--fs-accent)]"
                                  />
                                  <input
                                    value={proj.techStack}
                                    placeholder="Tools or stack"
                                    onChange={(e) =>
                                      updateActiveResume(
                                        (cur) => ({
                                          ...cur,
                                          projects: cur.projects.map((it) =>
                                            it.id === proj.id ? { ...it, techStack: e.target.value } : it,
                                          ),
                                        }),
                                        false,
                                      )
                                    }
                                    className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface)] px-2.5 py-1.5 text-xs outline-none focus:border-[var(--fs-accent)]"
                                  />
                                </div>
                                <div className="flex items-center justify-between pt-1">
                                  <span className="text-[11px] text-[var(--fs-text-secondary)]">Description</span>
                                  {proj.bullets.join(' ').trim().length > 10 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setImproveTarget({
                                          label: `${proj.name || 'Project'} description`,
                                          original: proj.bullets[0] || proj.bullets.join('\n'),
                                          targetRole: resume.targetRole,
                                          onAccept: (next) =>
                                            updateActiveResume((cur) => ({
                                              ...cur,
                                              projects: cur.projects.map((it) =>
                                                it.id === proj.id
                                                  ? { ...it, bullets: [next, ...it.bullets.slice(1)] }
                                                  : it,
                                              ),
                                            })),
                                        })
                                      }
                                      className="pressable inline-flex items-center gap-1 rounded-full bg-[var(--fs-accent)]/10 px-2.5 py-0.5 text-[11px] font-medium text-[var(--fs-accent)]"
                                    >
                                      <Sparkles className="size-3" />
                                      Improve
                                    </button>
                                  )}
                                </div>
                                <textarea
                                  rows={2}
                                  value={proj.bullets.join('\n')}
                                  onChange={(e) =>
                                    updateActiveResume(
                                      (cur) => ({
                                        ...cur,
                                        projects: cur.projects.map((it) =>
                                          it.id === proj.id ? { ...it, bullets: e.target.value.split('\n') } : it,
                                        ),
                                      }),
                                      false,
                                    )
                                  }
                                  placeholder="What did you build and how does it work?"
                                  className="w-full rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface)] p-2 text-xs outline-none focus:border-[var(--fs-accent)]"
                                />
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() =>
                                updateActiveResume((cur) => ({
                                  ...cur,
                                  projects: [
                                    ...cur.projects,
                                    { id: `proj-${Date.now()}`, name: '', role: '', techStack: '', link: '', bullets: [''] },
                                  ],
                                }))
                              }
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fs-accent)] py-1"
                            >
                              <Plus className="size-3.5" />
                              Add project
                            </button>
                          </div>
                        )}

                        {(['certifications', 'achievements', 'languages', 'publications', 'volunteer'] as const).includes(
                          secId as 'certifications',
                        ) && (
                          <div className="pt-2">
                            <textarea
                              rows={3}
                              value={(resume[secId as 'certifications'] || []).join('\n')}
                              onChange={(e) =>
                                updateActiveResume(
                                  (cur) => ({
                                    ...cur,
                                    [secId]: e.target.value.split('\n').filter((line) => line.trim().length > 0),
                                  }),
                                  false,
                                )
                              }
                              placeholder={`One ${SECTION_LABELS[secId].toLowerCase()} item per line...`}
                              className="w-full rounded-xl border border-[var(--fs-border)] bg-[var(--fs-bg)] p-2.5 text-xs outline-none focus:border-[var(--fs-accent)]"
                            />
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}

          {/* Single Add Section Button */}
          {availableOptionalToAdd.length > 0 && (
            <div className="relative pt-1">
              <button
                type="button"
                onClick={() => setAddSectionOpen((v) => !v)}
                className="pressable w-full flex items-center justify-center gap-1.5 rounded-2xl border border-dashed border-[var(--fs-border)] py-2.5 text-xs font-medium text-[var(--fs-text-secondary)] hover:text-[var(--fs-text)]"
              >
                <Plus className="size-3.5" />
                Add Section
              </button>

              <AnimatePresence>
                {addSectionOpen && (
                  <motion.div
                    initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }}
                    transition={SPRINGS.snappy}
                    className="mt-1.5 glass-elevated rounded-2xl p-1.5 flex flex-wrap gap-1.5"
                  >
                    {availableOptionalToAdd.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          updateActiveResume((cur) => ({
                            ...cur,
                            sectionOrder: [...cur.sectionOrder, opt.id],
                            hiddenSections: cur.hiddenSections.filter((s) => s !== opt.id),
                          }));
                          setExpandedSection(opt.id);
                          setAddSectionOpen(false);
                        }}
                        className="rounded-xl bg-[var(--fs-surface)] px-3 py-1.5 text-xs font-medium hover:text-[var(--fs-accent)]"
                      >
                        + {opt.label}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </section>

        {/* RIGHT PANEL — Clean Opaque Sheet Preview */}
        <section className={`flex flex-col items-center gap-3 ${mobileTab === 'edit' ? 'hidden lg:flex' : 'flex'}`}>
          <div className="w-full overflow-x-auto flex justify-center py-2">
            <PaperPreview resume={resume} highlightedSection={expandedSection} zoom={zoom} />
          </div>

          {/* Minimal Zoom & Page Pill */}
          <div className="no-print glass-frosted rounded-full px-3 py-1 flex items-center gap-2 text-xs">
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.1).toFixed(2))))}
              className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10"
            >
              <ZoomOut className="size-3.5" />
            </button>
            <span className="tabular-nums w-10 text-center text-[11px] font-medium">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => setZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}
              className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10"
            >
              <ZoomIn className="size-3.5" />
            </button>
            <span className="text-[11px] text-[var(--fs-text-secondary)] border-l border-[var(--fs-border)] pl-2">
              Page 1
            </span>
          </div>
        </section>
      </div>

      {/* Contextual Template Gallery Overlay */}
      <TemplateGalleryOverlay
        open={templatesOpen}
        resume={resume}
        onClose={() => setTemplatesOpen(false)}
        onSelect={(templateId) => {
          const spec = getTemplateSpec(templateId);
          updateActiveResume((cur) => ({
            ...cur,
            templateId: spec.id,
            style: { ...cur.style, fontFamily: spec.defaultFont, accentColor: spec.defaultAccent },
          }));
          flashNotice(`Applied ${spec.name} template`);
        }}
      />

      {/* Contextual AI Suggestion Panel */}
      <ContextualImprovePanel target={improveTarget} onClose={() => setImproveTarget(null)} />
    </div>
  );
}

export default function EditorPage() {
  return (
    <Suspense fallback={<div className="max-w-6xl mx-auto py-12 text-xs text-[var(--fs-text-secondary)]">Loading editor...</div>}>
      <EditorWorkspace />
    </Suspense>
  );
}
