'use client';

import {
  ArrowDown,
  ArrowUp,
  BookmarkCheck,
  Download,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Plus,
  Redo2,
  Trash2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useState } from 'react';
import { PaperPreview } from '@/components/resume/paper-preview';
import { analyzeResumeTS } from '@/lib/resume/engines';
import { downloadDocxClient, downloadPdfClient, downloadTextFormat } from '@/lib/resume/exporters';
import { RESUME_TEMPLATES } from '@/lib/resume/templates';
import { useResumeStore } from '@/store/resume-store';
import type { CareerStage } from '@/types/resume';

export default function EditorPage() {
  const resumes = useResumeStore((s) => s.resumes);
  const activeResumeId = useResumeStore((s) => s.activeResumeId);
  const updateActiveResume = useResumeStore((s) => s.updateActiveResume);
  const undoActiveResume = useResumeStore((s) => s.undoActiveResume);
  const redoActiveResume = useResumeStore((s) => s.redoActiveResume);
  const undoStack = useResumeStore((s) => s.undoStack);
  const redoStack = useResumeStore((s) => s.redoStack);
  const autosaveLabel = useResumeStore((s) => s.autosaveLabel);
  const saveVersionSnapshot = useResumeStore((s) => s.saveVersionSnapshot);
  const pushActivity = useResumeStore((s) => s.pushActivity);
  const dismissActivity = useResumeStore((s) => s.dismissActivity);

  const resume = resumes.find((r) => r.id === activeResumeId) ?? resumes[0];
  const [activeSection, setActiveSection] = useState<string>('personal');
  const [zoom, setZoom] = useState(0.9);
  const [distractionFree, setDistractionFree] = useState(false);
  const [exportMsg, setExportMsg] = useState<string | null>(null);

  if (!resume) return null;

  const analysis = analyzeResumeTS(resume);

  const moveSection = (sec: string, dir: -1 | 1) => {
    updateActiveResume((cur) => {
      const idx = cur.sectionOrder.indexOf(sec);
      const nextIdx = idx + dir;
      if (idx === -1 || nextIdx < 0 || nextIdx >= cur.sectionOrder.length) return cur;
      const order = [...cur.sectionOrder];
      const [item] = order.splice(idx, 1);
      order.splice(nextIdx, 0, item);
      return { ...cur, sectionOrder: order };
    });
  };

  const toggleHideSection = (sec: string) => {
    updateActiveResume((cur) => {
      const hidden = cur.hiddenSections.includes(sec)
        ? cur.hiddenSections.filter((s) => s !== sec)
        : [...cur.hiddenSections, sec];
      return { ...cur, hiddenSections: hidden };
    });
  };

  const handleExportPdf = async () => {
    const id = `pdf-${Date.now()}`;
    pushActivity({ id, title: 'Generating Vector PDF...', status: 'loading' });
    const engine = await downloadPdfClient(resume);
    setExportMsg(`Exported selectable-text PDF (${engine}).`);
    dismissActivity(id);
  };

  const handleExportDocx = async () => {
    const id = `docx-${Date.now()}`;
    pushActivity({ id, title: 'Generating Editable DOCX...', status: 'loading' });
    await downloadDocxClient(resume);
    setExportMsg('Exported editable .docx document.');
    dismissActivity(id);
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Apple Pages Top Floating Toolbar */}
      <div className="no-print glass-frosted rounded-2xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <input
            type="text"
            aria-label="Resume document title"
            value={resume.title}
            onChange={(e) => updateActiveResume((cur) => ({ ...cur, title: e.target.value }), false)}
            className="font-semibold bg-transparent border-b border-transparent focus:border-[var(--fs-accent)] outline-none px-1 py-0.5 w-44 sm:w-56"
          />
          <span className="hidden sm:inline text-[11px] text-[var(--fs-text-muted)]">{autosaveLabel}</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={undoActiveResume} disabled={!undoStack.length} aria-label="Undo" className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-30">
            <Undo2 className="size-4" />
          </button>
          <button type="button" onClick={redoActiveResume} disabled={!redoStack.length} aria-label="Redo" className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-30">
            <Redo2 className="size-4" />
          </button>

          <button type="button" onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.1).toFixed(2))))} aria-label="Zoom out" className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10">
            <ZoomOut className="size-4" />
          </button>
          <span className="tabular-nums text-[11px] w-10 text-center">{Math.round(zoom * 100)}%</span>
          <button type="button" onClick={() => setZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))} aria-label="Zoom in" className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10">
            <ZoomIn className="size-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              saveVersionSnapshot(`Manual Save (${analysis.overallScore}/100)`);
              setExportMsg('Saved version snapshot.');
            }}
            className="pressable inline-flex items-center gap-1 rounded-full glass-clear px-3 py-1.5 font-medium"
          >
            <BookmarkCheck className="size-3.5" />
            Save Version
          </button>

          <button type="button" onClick={() => void handleExportPdf()} className="pressable inline-flex items-center gap-1 rounded-full bg-[var(--fs-accent)] px-3 py-1.5 font-semibold text-white">
            <Download className="size-3.5" />
            PDF
          </button>
          <button type="button" onClick={() => void handleExportDocx()} className="pressable inline-flex items-center gap-1 rounded-full glass-clear px-3 py-1.5 font-semibold">
            DOCX
          </button>
          <button type="button" onClick={() => downloadTextFormat(resume, 'md')} className="hidden sm:inline-flex rounded-full glass-clear px-2.5 py-1.5 font-medium">
            MD
          </button>

          <button
            type="button"
            onClick={() => setDistractionFree((d) => !d)}
            aria-label="Toggle distraction free preview"
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
          >
            {distractionFree ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
          </button>
        </div>
      </div>

      {exportMsg && <div className="no-print text-xs text-[var(--fs-success)] px-1">{exportMsg}</div>}

      {/* Three-Panel Workspace: Left Structure & Form | Centre Live Paper Canvas | Right Style & Rubric */}
      <div className={distractionFree ? 'grid grid-cols-1' : 'grid grid-cols-1 xl:grid-cols-[360px_1fr_290px] gap-4 items-start'}>
        {/* LEFT PANEL: Structured Section Outline + Inline Field Editor */}
        {!distractionFree && (
          <section className="no-print glass-frosted rounded-2xl p-3.5 flex flex-col gap-3 max-h-[82dvh] overflow-y-auto text-xs">
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setActiveSection('personal')}
                className={`px-2.5 py-1 rounded-lg font-semibold ${activeSection === 'personal' ? 'bg-[var(--fs-accent)] text-white' : 'bg-black/5 dark:bg-white/10'}`}
              >
                Header
              </button>
              {resume.sectionOrder.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setActiveSection(sec)}
                  className={`px-2.5 py-1 rounded-lg font-semibold capitalize ${activeSection === sec ? 'bg-[var(--fs-accent)] text-white' : 'bg-black/5 dark:bg-white/10'}`}
                >
                  {sec}
                </button>
              ))}
            </div>

            {activeSection === 'personal' && (
              <div className="flex flex-col gap-2">
                {(['fullName', 'headline', 'email', 'phone', 'location', 'linkedin', 'github', 'portfolio'] as const).map((field) => (
                  <label key={field} className="flex flex-col gap-0.5">
                    <span className="text-[11px] capitalize text-[var(--fs-text-muted)]">{field}</span>
                    <input
                      type="text"
                      value={resume.personal[field]}
                      onChange={(e) =>
                        updateActiveResume((cur) => ({
                          ...cur,
                          personal: { ...cur.personal, [field]: e.target.value },
                        }), false)
                      }
                      className="rounded-xl bg-[var(--fs-surface)] border border-[var(--fs-border)] px-3 py-1.5 text-xs outline-none"
                    />
                  </label>
                ))}
              </div>
            )}

            {activeSection === 'summary' && (
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-[var(--fs-text-muted)]">Professional Summary</span>
                <textarea
                  rows={5}
                  value={resume.summary}
                  onChange={(e) => updateActiveResume((cur) => ({ ...cur, summary: e.target.value }), false)}
                  className="rounded-xl bg-[var(--fs-surface)] border border-[var(--fs-border)] px-3 py-2 text-xs outline-none resize-y"
                />
              </label>
            )}

            {activeSection === 'experience' && (
              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() =>
                    updateActiveResume((cur) => ({
                      ...cur,
                      experience: [
                        ...cur.experience,
                        { id: `exp-${Date.now()}`, role: 'Role', company: 'Company', location: '', startDate: '2025', endDate: 'Present', current: true, bullets: ['Describe verified action and observed outcome.'] },
                      ],
                    }))
                  }
                  className="inline-flex items-center gap-1 font-semibold text-[var(--fs-accent)]"
                >
                  <Plus className="size-3.5" />
                  Add Experience Entry
                </button>
                {resume.experience.map((exp, idx) => (
                  <div key={exp.id} className="rounded-xl bg-[var(--fs-surface)] border border-[var(--fs-border)] p-2.5 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={exp.role}
                        onChange={(e) =>
                          updateActiveResume((cur) => ({
                            ...cur,
                            experience: cur.experience.map((x, i) => (i === idx ? { ...x, role: e.target.value } : x)),
                          }), false)
                        }
                        placeholder="Role title"
                        className="font-semibold bg-transparent outline-none flex-1"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateActiveResume((cur) => ({
                            ...cur,
                            experience: cur.experience.filter((_, i) => i !== idx),
                          }))
                        }
                        aria-label="Delete experience"
                        className="text-[var(--fs-error)]"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        type="text"
                        value={exp.company}
                        onChange={(e) =>
                          updateActiveResume((cur) => ({
                            ...cur,
                            experience: cur.experience.map((x, i) => (i === idx ? { ...x, company: e.target.value } : x)),
                          }), false)
                        }
                        placeholder="Company"
                        className="rounded-lg bg-black/5 dark:bg-white/10 px-2 py-1"
                      />
                      <input
                        type="text"
                        value={exp.startDate}
                        onChange={(e) =>
                          updateActiveResume((cur) => ({
                            ...cur,
                            experience: cur.experience.map((x, i) => (i === idx ? { ...x, startDate: e.target.value } : x)),
                          }), false)
                        }
                        placeholder="Start Date"
                        className="rounded-lg bg-black/5 dark:bg-white/10 px-2 py-1"
                      />
                    </div>
                    <textarea
                      rows={3}
                      value={exp.bullets.join('\n')}
                      onChange={(e) =>
                        updateActiveResume((cur) => ({
                          ...cur,
                          experience: cur.experience.map((x, i) =>
                            i === idx ? { ...x, bullets: e.target.value.split('\n') } : x,
                          ),
                        }), false)
                      }
                      placeholder="One bullet per line..."
                      className="rounded-lg bg-black/5 dark:bg-white/10 p-2 outline-none"
                    />
                  </div>
                ))}
              </div>
            )}

            {activeSection === 'projects' && (
              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() =>
                    updateActiveResume((cur) => ({
                      ...cur,
                      projects: [...cur.projects, { id: `prj-${Date.now()}`, name: 'New Project', role: '', techStack: 'TypeScript', link: '', bullets: ['Explain what you built and tested.'] }],
                    }))
                  }
                  className="inline-flex items-center gap-1 font-semibold text-[var(--fs-accent)]"
                >
                  <Plus className="size-3.5" />
                  Add Project
                </button>
                {resume.projects.map((p, idx) => (
                  <div key={p.id} className="rounded-xl bg-[var(--fs-surface)] border border-[var(--fs-border)] p-2.5 flex flex-col gap-2">
                    <input
                      type="text"
                      value={p.name}
                      onChange={(e) =>
                        updateActiveResume((cur) => ({
                          ...cur,
                          projects: cur.projects.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)),
                        }), false)
                      }
                      className="font-semibold bg-transparent outline-none"
                    />
                    <input
                      type="text"
                      value={p.techStack}
                      onChange={(e) =>
                        updateActiveResume((cur) => ({
                          ...cur,
                          projects: cur.projects.map((x, i) => (i === idx ? { ...x, techStack: e.target.value } : x)),
                        }), false)
                      }
                      placeholder="Tech stack"
                      className="rounded-lg bg-black/5 dark:bg-white/10 px-2 py-1"
                    />
                    <textarea
                      rows={3}
                      value={p.bullets.join('\n')}
                      onChange={(e) =>
                        updateActiveResume((cur) => ({
                          ...cur,
                          projects: cur.projects.map((x, i) => (i === idx ? { ...x, bullets: e.target.value.split('\n') } : x)),
                        }), false)
                      }
                      className="rounded-lg bg-black/5 dark:bg-white/10 p-2 outline-none"
                    />
                  </div>
                ))}
              </div>
            )}

            {activeSection === 'education' && (
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    updateActiveResume((cur) => ({
                      ...cur,
                      education: [...cur.education, { id: `edu-${Date.now()}`, degree: 'Degree', institution: 'Institution', location: '', graduationDate: '2026', score: '', coursework: '' }],
                    }))
                  }
                  className="inline-flex items-center gap-1 font-semibold text-[var(--fs-accent)]"
                >
                  <Plus className="size-3.5" />
                  Add Education
                </button>
                {resume.education.map((ed, idx) => (
                  <div key={ed.id} className="rounded-xl bg-[var(--fs-surface)] border border-[var(--fs-border)] p-2.5 flex flex-col gap-1.5">
                    <input type="text" value={ed.degree} onChange={(e) => updateActiveResume((cur) => ({ ...cur, education: cur.education.map((x, i) => (i === idx ? { ...x, degree: e.target.value } : x)) }), false)} className="font-semibold bg-transparent outline-none" />
                    <input type="text" value={ed.institution} onChange={(e) => updateActiveResume((cur) => ({ ...cur, education: cur.education.map((x, i) => (i === idx ? { ...x, institution: e.target.value } : x)) }), false)} className="rounded-lg bg-black/5 dark:bg-white/10 px-2 py-1" />
                    <input type="text" value={ed.graduationDate} onChange={(e) => updateActiveResume((cur) => ({ ...cur, education: cur.education.map((x, i) => (i === idx ? { ...x, graduationDate: e.target.value } : x)) }), false)} className="rounded-lg bg-black/5 dark:bg-white/10 px-2 py-1" />
                  </div>
                ))}
              </div>
            )}

            {activeSection === 'skills' && (
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-[var(--fs-text-muted)]">Technical Skills (comma-separated)</span>
                <textarea
                  rows={4}
                  value={resume.technicalSkills.join(', ')}
                  onChange={(e) =>
                    updateActiveResume((cur) => ({
                      ...cur,
                      technicalSkills: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    }), false)
                  }
                  className="rounded-xl bg-[var(--fs-surface)] border border-[var(--fs-border)] px-3 py-2 outline-none"
                />
              </label>
            )}

            {(activeSection === 'certifications' || activeSection === 'achievements') && (
              <label className="flex flex-col gap-1">
                <span className="text-[11px] capitalize text-[var(--fs-text-muted)]">{activeSection} (one per line)</span>
                <textarea
                  rows={5}
                  value={resume[activeSection].join('\n')}
                  onChange={(e) =>
                    updateActiveResume((cur) => ({
                      ...cur,
                      [activeSection]: e.target.value.split('\n').filter((x) => x.trim().length > 0),
                    }), false)
                  }
                  className="rounded-xl bg-[var(--fs-surface)] border border-[var(--fs-border)] px-3 py-2 outline-none"
                />
              </label>
            )}

            {/* Section Reorder & Visibility */}
            <div className="pt-3 border-t border-[var(--fs-border)] flex flex-col gap-1">
              <div className="text-[11px] font-semibold text-[var(--fs-text-muted)] mb-1">Section Order & Visibility</div>
              {resume.sectionOrder.map((sec, idx) => {
                const isHidden = resume.hiddenSections.includes(sec);
                return (
                  <div key={sec} className="flex items-center justify-between py-1">
                    <span className={`capitalize ${isHidden ? 'line-through opacity-50' : ''}`}>{sec}</span>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => moveSection(sec, -1)} disabled={idx === 0} aria-label={`Move ${sec} up`} className="p-1 disabled:opacity-30">
                        <ArrowUp className="size-3.5" />
                      </button>
                      <button type="button" onClick={() => moveSection(sec, 1)} disabled={idx === resume.sectionOrder.length - 1} aria-label={`Move ${sec} down`} className="p-1 disabled:opacity-30">
                        <ArrowDown className="size-3.5" />
                      </button>
                      <button type="button" onClick={() => toggleHideSection(sec)} aria-label={`Toggle ${sec} visibility`} className="p-1">
                        {isHidden ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* CENTRE PANEL: Clean Printable Document Paper Canvas */}
        <div className="min-w-0">
          <PaperPreview resume={resume} highlightedSection={activeSection} zoom={zoom} />
        </div>

        {/* RIGHT PANEL: Styling Controls + Live Rubric Score */}
        {!distractionFree && (
          <aside className="no-print glass-frosted rounded-2xl p-4 flex flex-col gap-4 text-xs">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-semibold">Live Rubric Score</span>
                <span className="tabular-nums text-base font-semibold text-[var(--fs-accent)]">{analysis.overallScore}/100</span>
              </div>
              <p className="text-[11px] text-[var(--fs-text-muted)] mt-0.5">
                {analysis.findings.length} issue(s) detected
              </p>
            </div>

            <div className="flex flex-col gap-2.5 pt-2 border-t border-[var(--fs-border)]">
              <label className="flex flex-col gap-1">
                <span className="text-[var(--fs-text-muted)]">Template Layout</span>
                <select
                  value={resume.templateId}
                  onChange={(e) => updateActiveResume((cur) => ({ ...cur, templateId: e.target.value }))}
                  className="rounded-xl bg-[var(--fs-surface)] border border-[var(--fs-border)] px-2.5 py-1.5"
                >
                  {RESUME_TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[var(--fs-text-muted)]">Career Stage (Fair Rubric)</span>
                <select
                  value={resume.careerStage}
                  onChange={(e) => updateActiveResume((cur) => ({ ...cur, careerStage: e.target.value as CareerStage }))}
                  className="rounded-xl bg-[var(--fs-surface)] border border-[var(--fs-border)] px-2.5 py-1.5"
                >
                  <option value="student">Student</option>
                  <option value="fresher">Fresher / Intern</option>
                  <option value="mid">Mid-Level</option>
                  <option value="senior">Senior / Lead</option>
                  <option value="executive">Executive</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[var(--fs-text-muted)]">Font Family & Page Size</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    value={resume.style.fontFamily}
                    onChange={(e) => updateActiveResume((cur) => ({ ...cur, style: { ...cur.style, fontFamily: e.target.value as 'system-sans' | 'serif' | 'mono' } }))}
                    className="rounded-xl bg-[var(--fs-surface)] border border-[var(--fs-border)] px-2 py-1.5"
                  >
                    <option value="system-sans">Sans (System)</option>
                    <option value="serif">Serif (Georgia)</option>
                    <option value="mono">Monospace</option>
                  </select>
                  <select
                    value={resume.style.pageSize}
                    onChange={(e) => updateActiveResume((cur) => ({ ...cur, style: { ...cur.style, pageSize: e.target.value as 'A4' | 'LETTER' } }))}
                    className="rounded-xl bg-[var(--fs-surface)] border border-[var(--fs-border)] px-2 py-1.5"
                  >
                    <option value="A4">A4</option>
                    <option value="LETTER">US Letter</option>
                  </select>
                </div>
              </label>

              <label className="flex flex-col gap-1">
                <span className="flex justify-between text-[var(--fs-text-muted)]">
                  <span>Body Size</span>
                  <span className="tabular-nums">{resume.style.fontSizePt} pt</span>
                </span>
                <input
                  type="range"
                  min={8.5}
                  max={12}
                  step={0.5}
                  value={resume.style.fontSizePt}
                  onChange={(e) => updateActiveResume((cur) => ({ ...cur, style: { ...cur.style, fontSizePt: Number(e.target.value) } }), false)}
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="flex justify-between text-[var(--fs-text-muted)]">
                  <span>Page Margins</span>
                  <span className="tabular-nums">{resume.style.marginMm} mm</span>
                </span>
                <input
                  type="range"
                  min={10}
                  max={24}
                  step={1}
                  value={resume.style.marginMm}
                  onChange={(e) => updateActiveResume((cur) => ({ ...cur, style: { ...cur.style, marginMm: Number(e.target.value) } }), false)}
                />
              </label>

              <label className="flex items-center justify-between">
                <span className="text-[var(--fs-text-muted)]">Accent Color</span>
                <input
                  type="color"
                  value={resume.style.accentColor}
                  onChange={(e) => updateActiveResume((cur) => ({ ...cur, style: { ...cur.style, accentColor: e.target.value } }), false)}
                  className="size-7 rounded cursor-pointer bg-transparent"
                />
              </label>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
