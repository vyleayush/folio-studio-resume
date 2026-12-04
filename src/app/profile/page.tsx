'use client';

import { ArrowDownToLine, ArrowUpFromLine, CheckCircle2, Copy, MessageSquareQuote, UserCircle2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useResumeStore } from '@/store/resume-store';

export default function CareerProfilePage() {
  const careerProfile = useResumeStore((s) => s.careerProfile);
  const updateCareerProfile = useResumeStore((s) => s.updateCareerProfile);
  const syncProfileToActiveResume = useResumeStore((s) => s.syncProfileToActiveResume);
  const syncActiveResumeToProfile = useResumeStore((s) => s.syncActiveResumeToProfile);
  const resumes = useResumeStore((s) => s.resumes);
  const activeResumeId = useResumeStore((s) => s.activeResumeId);

  const active = useMemo(() => resumes.find((r) => r.id === activeResumeId) ?? resumes[0], [resumes, activeResumeId]);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const flashNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 2600);
  };

  const copyText = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const linkedInHeadline = useMemo(() => {
    const topSkills = careerProfile.technicalSkills.slice(0, 4).join(' · ');
    return `${careerProfile.personal.headline || active?.targetRole || 'Software Engineer'}${topSkills ? ` | ${topSkills}` : ''}`;
  }, [careerProfile, active?.targetRole]);

  const linkedInAbout = useMemo(() => {
    const firstExp = careerProfile.experience[0];
    const skills = careerProfile.technicalSkills.slice(0, 8).join(', ');
    return `${careerProfile.personal.fullName || 'Candidate'} — ${careerProfile.personal.headline || active?.targetRole || 'Engineering Specialist'}.\n\n${
      firstExp
        ? `Most recently served as ${firstExp.role} at ${firstExp.company}, focusing on ${firstExp.bullets[0] || 'end-to-end product execution'}.`
        : 'Experienced in shipping end-to-end engineering systems.'
    }\n\nCore toolkit: ${skills || 'Full-stack delivery, architecture, testing'}.`;
  }, [careerProfile, active?.targetRole]);

  const interviewQuestions = useMemo(() => {
    const qs: string[] = [];
    careerProfile.experience.slice(0, 2).forEach((exp) => {
      if (exp.bullets[0]) {
        qs.push(`Walk through your architecture decisions and trade-offs when you ${exp.bullets[0].replace(/\.$/, '').toLowerCase()} at ${exp.company}.`);
      }
    });
    careerProfile.projects.slice(0, 2).forEach((p) => {
      qs.push(`What edge cases, bottlenecks, or failure modes did you resolve while building ${p.name}${p.techStack ? ` (${p.techStack})` : ''}?`);
    });
    if (careerProfile.technicalSkills.length > 0) {
      qs.push(`Compare how you apply ${careerProfile.technicalSkills.slice(0, 3).join(', ')} under production constraints.`);
    }
    return qs;
  }, [careerProfile]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Master Career Profile & Career Tools</h1>
          <p className="text-xs text-[var(--fs-text-secondary)]">
            Single source of truth for your verified background. Sync selectively to targeted resumes without losing per-role tailoring.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              syncActiveResumeToProfile();
              flashNotice(`Updated master profile from "${active?.title ?? 'Active Resume'}".`);
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--fs-border)] bg-[var(--fs-surface)] px-3.5 py-2 text-xs font-medium hover:border-[var(--fs-accent)]"
          >
            <ArrowDownToLine className="size-3.5" />
            Pull From Active Resume
          </button>
          <button
            type="button"
            onClick={() => {
              syncProfileToActiveResume();
              flashNotice(`Synced master profile fields into "${active?.title ?? 'Active Resume'}".`);
            }}
            className="pressable inline-flex items-center gap-1.5 rounded-full bg-[var(--fs-accent)] px-4 py-2 text-xs font-semibold text-white"
          >
            <ArrowUpFromLine className="size-3.5" />
            Push to Active Resume
          </button>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-medium text-emerald-500">
          <CheckCircle2 className="size-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Editable Master Profile */}
        <section className="lg:col-span-6 rounded-2xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <UserCircle2 className="size-4 text-[var(--fs-accent)]" />
            <h2>Canonical Identity & Skills</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-xs font-medium">
              Full Name
              <input
                value={careerProfile.personal.fullName}
                onChange={(e) =>
                  updateCareerProfile({
                    ...careerProfile,
                    personal: { ...careerProfile.personal, fullName: e.target.value },
                  })
                }
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--fs-accent)]"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium">
              Master Headline
              <input
                value={careerProfile.personal.headline}
                onChange={(e) =>
                  updateCareerProfile({
                    ...careerProfile,
                    headline: e.target.value,
                    personal: { ...careerProfile.personal, headline: e.target.value },
                  })
                }
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--fs-accent)]"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium">
              Email
              <input
                value={careerProfile.personal.email}
                onChange={(e) =>
                  updateCareerProfile({
                    ...careerProfile,
                    personal: { ...careerProfile.personal, email: e.target.value },
                  })
                }
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--fs-accent)]"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium">
              Location
              <input
                value={careerProfile.personal.location}
                onChange={(e) =>
                  updateCareerProfile({
                    ...careerProfile,
                    personal: { ...careerProfile.personal, location: e.target.value },
                  })
                }
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--fs-accent)]"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium sm:col-span-2">
              Verified Technical Skills (comma-separated)
              <input
                value={careerProfile.technicalSkills.join(', ')}
                onChange={(e) =>
                  updateCareerProfile({
                    ...careerProfile,
                    technicalSkills: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--fs-accent)]"
              />
            </label>
          </div>

          <div className="mt-2 border-t border-[var(--fs-border)] pt-3 text-xs text-[var(--fs-text-secondary)]">
            Stored records: <strong>{careerProfile.experience.length}</strong> experience roles ·{' '}
            <strong>{careerProfile.education.length}</strong> education entries ·{' '}
            <strong>{careerProfile.projects.length}</strong> projects ·{' '}
            <strong>{careerProfile.technicalSkills.length}</strong> verified skills.
          </div>
        </section>

        {/* Derived LinkedIn, Bio & Interview Prompts */}
        <section className="lg:col-span-6 flex flex-col gap-4">
          <div className="rounded-2xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-4">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--fs-accent)]">
                LinkedIn Headline & About Copy
              </h2>
              <button
                type="button"
                onClick={() => copyText('linkedin', `${linkedInHeadline}\n\n${linkedInAbout}`)}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--fs-border)] px-2.5 py-1 text-[11px]"
              >
                <Copy className="size-3" />
                {copiedId === 'linkedin' ? 'Copied' : 'Copy Both'}
              </button>
            </div>
            <p className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] p-2.5 text-xs font-semibold">
              {linkedInHeadline}
            </p>
            <pre className="mt-2 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] p-3 font-sans text-xs leading-relaxed whitespace-pre-wrap text-[var(--fs-text-secondary)]">
              {linkedInAbout}
            </pre>
          </div>

          <div className="rounded-2xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold mb-2">
              <MessageSquareQuote className="size-4 text-[var(--fs-accent)]" />
              <h2>Practice Interview Questions From Your Resume</h2>
            </div>
            <ul className="flex flex-col gap-2">
              {interviewQuestions.map((q) => (
                <li
                  key={q}
                  className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] p-2.5 text-xs leading-relaxed text-[var(--fs-text-secondary)]"
                >
                  {q}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
