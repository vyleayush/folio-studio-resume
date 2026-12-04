'use client';

import { getTemplateSpec } from '@/lib/resume/templates';
import type { StructuredResume } from '@/types/resume';

interface PaperPreviewProps {
  resume: StructuredResume;
  highlightedSection?: string | null;
  zoom?: number;
}

export function PaperPreview({ resume, highlightedSection, zoom = 1 }: PaperPreviewProps) {
  const tpl = getTemplateSpec(resume.templateId);
  const s = resume.style;
  const hidden = new Set(resume.hiddenSections);

  const fontStack =
    s.fontFamily === 'serif'
      ? 'Georgia, "Times New Roman", serif'
      : s.fontFamily === 'mono'
        ? 'ui-monospace, "SF Mono", Menlo, monospace'
        : '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Arial, sans-serif';

  const padPx = Math.round(s.marginMm * 2.5);
  const accent = s.accentColor || tpl.defaultAccent;
  const textCol = s.textColor || '#171717';
  const contactItems = [
    resume.personal.email,
    resume.personal.phone,
    resume.personal.location,
    resume.personal.linkedin,
    resume.personal.github,
    resume.personal.portfolio,
  ].filter(Boolean);

  const highlightRing = (sec: string) =>
    highlightedSection === sec ? 'ring-2 ring-[#007AFF]/50 rounded-md p-1 -m-1 transition-shadow' : '';

  const renderSection = (sec: string) => {
    if (hidden.has(sec)) return null;
    if (sec === 'summary' && resume.summary.trim()) {
      return (
        <section key="summary" className={highlightRing('summary')}>
          <h3 style={{ color: accent, borderColor: accent }} className="text-[10.5px] font-bold uppercase tracking-wider border-b pb-0.5 mb-1.5">
            {tpl.id === 'student-fresher' ? 'Career Objective' : 'Professional Summary'}
          </h3>
          <p className="leading-[1.45]">{resume.summary}</p>
        </section>
      );
    }
    if (sec === 'experience' && resume.experience.length > 0) {
      return (
        <section key="experience" className={highlightRing('experience')}>
          <h3 style={{ color: accent, borderColor: accent }} className="text-[10.5px] font-bold uppercase tracking-wider border-b pb-0.5 mb-1.5">
            {tpl.id === 'freelancer' ? 'Client Engagements & Experience' : 'Experience'}
          </h3>
          <div className="flex flex-col gap-2.5">
            {resume.experience.map((exp) => (
              <div key={exp.id}>
                <div className="flex items-baseline justify-between gap-2 font-semibold">
                  <span>
                    {exp.role || 'Role'} {exp.company ? `— ${exp.company}` : ''}
                  </span>
                  <span className="text-[10px] font-normal text-neutral-600 shrink-0 tabular-nums">
                    {exp.startDate} {exp.startDate || exp.endDate || exp.current ? '–' : ''}{' '}
                    {exp.current ? 'Present' : exp.endDate}
                  </span>
                </div>
                {exp.bullets.length > 0 && (
                  <ul className="list-disc pl-4 mt-1 space-y-0.5">
                    {exp.bullets.map((b, i) => (
                      <li key={`${exp.id}-${i}`}>{b}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
      );
    }
    if (sec === 'projects' && resume.projects.length > 0) {
      return (
        <section key="projects" className={highlightRing('projects')}>
          <h3 style={{ color: accent, borderColor: accent }} className="text-[10.5px] font-bold uppercase tracking-wider border-b pb-0.5 mb-1.5">
            {tpl.id === 'video-editor' ? 'Selected Cuts & Productions' : 'Projects'}
          </h3>
          <div className="flex flex-col gap-2">
            {resume.projects.map((p) => (
              <div key={p.id}>
                <div className="flex items-baseline justify-between gap-2 font-semibold">
                  <span>{p.name}</span>
                  {p.techStack && <span className="text-[10px] font-normal text-neutral-600">{p.techStack}</span>}
                </div>
                {p.bullets.length > 0 && (
                  <ul className="list-disc pl-4 mt-0.5 space-y-0.5">
                    {p.bullets.map((b, i) => (
                      <li key={`${p.id}-${i}`}>{b}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
      );
    }
    if (sec === 'education' && resume.education.length > 0) {
      return (
        <section key="education" className={highlightRing('education')}>
          <h3 style={{ color: accent, borderColor: accent }} className="text-[10.5px] font-bold uppercase tracking-wider border-b pb-0.5 mb-1.5">
            Education
          </h3>
          <div className="flex flex-col gap-1.5">
            {resume.education.map((ed) => (
              <div key={ed.id} className="flex items-baseline justify-between gap-2">
                <div>
                  <span className="font-semibold">{ed.degree}</span>
                  {ed.institution && <span className="text-neutral-700"> — {ed.institution}</span>}
                  {ed.score && <span className="text-neutral-600 text-[10px]"> · {ed.score}</span>}
                </div>
                <span className="text-[10px] text-neutral-600 shrink-0 tabular-nums">{ed.graduationDate}</span>
              </div>
            ))}
          </div>
        </section>
      );
    }
    if (sec === 'skills' && (resume.technicalSkills.length > 0 || resume.softSkills.length > 0)) {
      return (
        <section key="skills" className={highlightRing('skills')}>
          <h3 style={{ color: accent, borderColor: accent }} className="text-[10.5px] font-bold uppercase tracking-wider border-b pb-0.5 mb-1.5">
            {tpl.id === 'video-editor' ? 'Editing Suites & Gear' : 'Skills'}
          </h3>
          {resume.technicalSkills.length > 0 && (
            <p>
              <strong className="font-semibold">Technical:</strong> {resume.technicalSkills.join(', ')}
            </p>
          )}
          {resume.softSkills.length > 0 && (
            <p className="mt-0.5">
              <strong className="font-semibold">Collaboration:</strong> {resume.softSkills.join(', ')}
            </p>
          )}
        </section>
      );
    }
    if (sec === 'certifications' && resume.certifications.length > 0) {
      return (
        <section key="certifications" className={highlightRing('certifications')}>
          <h3 style={{ color: accent, borderColor: accent }} className="text-[10.5px] font-bold uppercase tracking-wider border-b pb-0.5 mb-1.5">
            Certifications
          </h3>
          <ul className="list-disc pl-4 space-y-0.5">
            {resume.certifications.map((c, i) => <li key={i}>{c}</li>)}
          </ul>
        </section>
      );
    }
    if (sec === 'achievements' && resume.achievements.length > 0) {
      return (
        <section key="achievements" className={highlightRing('achievements')}>
          <h3 style={{ color: accent, borderColor: accent }} className="text-[10.5px] font-bold uppercase tracking-wider border-b pb-0.5 mb-1.5">
            {tpl.id === 'academic-cv' ? 'Publications & Honors' : 'Achievements'}
          </h3>
          <ul className="list-disc pl-4 space-y-0.5">
            {resume.achievements.map((a, i) => <li key={i}>{a}</li>)}
          </ul>
        </section>
      );
    }
    return null;
  };

  // Layout variant differences across our 12 templates
  const isSidebarLayout = tpl.layout === 'sidebar-left';
  const isSplitHeader = tpl.layout === 'split-header';

  return (
    <div className="w-full flex justify-center overflow-x-auto pb-4">
      <div
        style={{
          transform: zoom !== 1 ? `scale(${zoom})` : undefined,
          transformOrigin: 'top center',
          fontFamily: fontStack,
          fontSize: `${Math.max(9.5, s.fontSizePt + 1)}px`,
          lineHeight: s.lineHeight,
          color: textCol,
          maxWidth: s.pageSize === 'LETTER' ? '790px' : '760px',
          minHeight: s.pageSize === 'LETTER' ? '1020px' : '1060px',
        }}
        className="resume-paper w-full bg-white text-[#171717] shadow-xl border border-neutral-200 rounded-sm overflow-hidden"
      >
        {isSidebarLayout ? (
          <div className="grid grid-cols-[31%_69%] min-h-[1060px]">
            <div style={{ backgroundColor: `${accent}12`, padding: `${padPx}px 18px` }} className="border-r border-neutral-200 flex flex-col gap-4">
              <div className={highlightRing('personal')}>
                <h2 style={{ color: accent }} className="text-lg font-bold leading-tight">
                  {resume.personal.fullName || 'Your Name'}
                </h2>
                {resume.personal.headline && <p className="text-[10.5px] text-neutral-700 mt-1">{resume.personal.headline}</p>}
                <div className="mt-3 flex flex-col gap-1 text-[9.5px] text-neutral-700 break-words">
                  {contactItems.map((c, i) => <span key={i}>{c}</span>)}
                </div>
              </div>
              {renderSection('skills')}
              {renderSection('education')}
              {renderSection('certifications')}
            </div>

            <div style={{ padding: `${padPx}px` }} className="flex flex-col gap-4">
              {resume.sectionOrder
                .filter((k) => !['skills', 'education', 'certifications'].includes(k))
                .map((sec) => renderSection(sec))}
            </div>
          </div>
        ) : (
          <div style={{ padding: `${padPx}px` }} className="flex flex-col gap-3.5">
            {/* Single-column or Split-header Top Block */}
            <header
              style={isSplitHeader ? { borderBottomColor: accent } : undefined}
              className={`${highlightRing('personal')} ${
                isSplitHeader
                  ? 'border-b-2 pb-3 flex flex-wrap items-end justify-between gap-3'
                  : 'pb-2 border-b border-neutral-300'
              }`}
            >
              <div>
                <h2
                  style={{ color: isSplitHeader ? accent : textCol }}
                  className="text-2xl font-bold tracking-tight leading-tight"
                >
                  {resume.personal.fullName || 'Your Name'}
                </h2>
                {resume.personal.headline && (
                  <p className="text-xs text-neutral-600 mt-0.5">{resume.personal.headline}</p>
                )}
              </div>

              <div className={`${isSplitHeader ? 'text-right' : 'mt-1.5'} text-[10px] text-neutral-700 flex flex-wrap gap-x-2.5 gap-y-0.5`}>
                {contactItems.map((c, i) => (
                  <span key={i}>{c}</span>
                ))}
              </div>
            </header>

            {resume.sectionOrder.map((sec) => renderSection(sec))}
          </div>
        )}
      </div>
    </div>
  );
}
