'use client';

import { ArrowLeft, ArrowRight, CheckCircle2, FilePlus2, Sparkles, UserCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { SPRINGS } from '@/lib/motion';
import { RESUME_TEMPLATES } from '@/lib/resume/templates';
import { useResumeStore } from '@/store/resume-store';
import type { CareerStage, EducationItem, ExperienceItem, ProjectItem, StructuredResume } from '@/types/resume';

const STAGE_OPTIONS: { value: CareerStage; label: string; hint: string }[] = [
  { value: 'student', label: 'Student / Intern', hint: 'Prioritizes coursework, projects, hackathons, and campus impact.' },
  { value: 'fresher', label: 'Fresher / New Grad', hint: 'Balances academic projects, internships, and core technical stack.' },
  { value: 'mid', label: 'Mid-Level (2-6 yrs)', hint: 'Emphasizes shipped systems, ownership, and measurable execution.' },
  { value: 'senior', label: 'Senior / Staff (6+ yrs)', hint: 'Highlights architecture, cross-team scope, and business leverage.' },
  { value: 'executive', label: 'Director / Executive', hint: 'Focuses on org leadership, strategy, and P&L / operational outcomes.' },
];

export default function GuidedCreatorPage() {
  const router = useRouter();
  const createResume = useResumeStore((s) => s.createResume);

  const [step, setStep] = useState(0);
  const [title, setTitle] = useState('Software Engineering Resume');
  const [careerStage, setCareerStage] = useState<CareerStage>('fresher');
  const [targetRole, setTargetRole] = useState('Full Stack Software Engineer');
  const [templateId, setTemplateId] = useState('classic-ats');

  const [fullName, setFullName] = useState('');
  const [headline, setHeadline] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [github, setGithub] = useState('');

  const [degree, setDegree] = useState('B.Tech in Computer Science');
  const [institution, setInstitution] = useState('');
  const [graduationDate, setGraduationDate] = useState('');
  const [score, setScore] = useState('');
  const [coursework, setCoursework] = useState('');

  const [role, setRole] = useState('');
  const [company, setCompany] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('Present');
  const [expBulletsText, setExpBulletsText] = useState('');

  const [projName, setProjName] = useState('');
  const [projStack, setProjStack] = useState('');
  const [projBulletsText, setProjBulletsText] = useState('');

  const [skillsText, setSkillsText] = useState('TypeScript, React, Next.js, Python, FastAPI, PostgreSQL');
  const [summaryDraft, setSummaryDraft] = useState('');

  const isEarlyCareer = careerStage === 'student' || careerStage === 'fresher';

  const steps = useMemo(
    () => [
      { id: 'goal', title: 'Career Stage & Target Role' },
      { id: 'identity', title: 'Contact & Header' },
      { id: 'education', title: 'Education Background' },
      { id: 'work', title: isEarlyCareer ? 'Projects & Internships' : 'Work Experience' },
      { id: 'skills', title: 'Skills, Summary & Preview' },
    ],
    [isEarlyCareer],
  );

  const computedSummary = useMemo(() => {
    if (summaryDraft.trim()) return summaryDraft.trim();
    const skillList = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 5)
      .join(', ');
    if (isEarlyCareer) {
      return `${careerStage === 'student' ? 'Computer science student' : 'Early-career engineer'} targeting ${targetRole || 'Software Engineering'} roles${skillList ? ` with hands-on experience in ${skillList}` : ''}.`;
    }
    return `${targetRole || 'Engineering professional'} with experience across ${skillList || 'production software delivery'}, focused on reliable architecture and measurable execution.`;
  }, [summaryDraft, skillsText, isEarlyCareer, careerStage, targetRole]);

  const handleFinish = () => {
    const expBullets = expBulletsText
      .split('\n')
      .map((l) => l.replace(/^[-•*]\s*/, '').trim())
      .filter(Boolean);
    const projBullets = projBulletsText
      .split('\n')
      .map((l) => l.replace(/^[-•*]\s*/, '').trim())
      .filter(Boolean);

    const education: EducationItem[] = institution.trim()
      ? [
          {
            id: `edu-${Date.now()}`,
            degree: degree.trim() || 'Degree',
            institution: institution.trim(),
            location: '',
            graduationDate: graduationDate.trim(),
            score: score.trim(),
            coursework: coursework.trim(),
          },
        ]
      : [];

    const experience: ExperienceItem[] =
      role.trim() || company.trim() || expBullets.length > 0
        ? [
            {
              id: `exp-${Date.now()}`,
              role: role.trim() || (isEarlyCareer ? 'Engineering Intern' : targetRole),
              company: company.trim() || 'Organization',
              location: '',
              startDate: startDate.trim() || '2025',
              endDate: endDate.trim() || 'Present',
              current: endDate.toLowerCase().includes('present'),
              bullets: expBullets,
            },
          ]
        : [];

    const projects: ProjectItem[] =
      projName.trim() || projBullets.length > 0
        ? [
            {
              id: `proj-${Date.now()}`,
              name: projName.trim() || 'Featured Project',
              role: 'Builder',
              techStack: projStack.trim(),
              link: '',
              bullets: projBullets,
            },
          ]
        : [];

    const selectedTpl = RESUME_TEMPLATES.find((t) => t.id === templateId);
    const sectionOrder = isEarlyCareer
      ? ['summary', 'education', 'projects', 'skills', 'experience', 'certifications', 'achievements']
      : ['summary', 'experience', 'projects', 'skills', 'education', 'certifications', 'achievements'];

    const payload: Partial<StructuredResume> = {
      title: title.trim() || `${targetRole || 'Custom'} Resume`,
      templateId,
      careerStage,
      targetRole: targetRole.trim() || 'Software Engineer',
      personal: {
        fullName: fullName.trim() || 'Candidate Name',
        headline: headline.trim() || targetRole.trim(),
        email: email.trim(),
        phone: phone.trim(),
        location: location.trim(),
        linkedin: linkedin.trim(),
        github: github.trim(),
        portfolio: '',
      },
      summary: computedSummary,
      education,
      experience,
      projects,
      technicalSkills: skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      sectionOrder,
      style: {
        fontFamily: selectedTpl?.defaultFont ?? 'serif',
        fontSizePt: 10,
        headingScale: 1.15,
        lineHeight: 1.38,
        marginMm: 14,
        accentColor: selectedTpl?.defaultAccent ?? '#007AFF',
        textColor: '#111827',
        pageSize: 'A4',
      },
    };

    createResume(payload);
    router.push('/editor');
  };

  return (
    <div className="flex flex-col gap-5 max-w-4xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Guided Resume Creator</h1>
          <p className="text-xs text-[var(--fs-text-secondary)]">
            Adaptive intake tailors section priority to your career stage without fabricating unverified claims.
          </p>
        </div>
        <span className="rounded-full border border-[var(--fs-border)] bg-[var(--fs-surface)] px-3 py-1 text-xs font-medium tabular-nums">
          Step {step + 1} of {steps.length}
        </span>
      </div>

      {/* Step Indicator */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {steps.map((s, idx) => {
          const active = idx === step;
          const done = idx < step;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(idx)}
              className={`rounded-xl border px-3 py-2 text-left transition-colors ${
                active
                  ? 'border-[var(--fs-accent)] bg-[var(--fs-accent)]/10 text-[var(--fs-accent)]'
                  : done
                    ? 'border-[var(--fs-border)] bg-[var(--fs-surface)] text-[var(--fs-text-primary)]'
                    : 'border-[var(--fs-border)] bg-transparent text-[var(--fs-text-tertiary)]'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider">
                <span>0{idx + 1}</span>
                {done && <CheckCircle2 className="size-3.5 text-emerald-500" />}
              </div>
              <p className="mt-0.5 truncate text-xs font-medium">{s.title}</p>
            </button>
          );
        })}
      </div>

      <motion.section
        key={step}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={SPRINGS.snappy}
        className="rounded-2xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 shadow-sm"
      >
        {step === 0 && (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5 text-xs font-medium">
                Document Title
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-2 text-sm outline-none focus:border-[var(--fs-accent)]"
                  placeholder="e.g. Backend Engineer — Stripe"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-xs font-medium">
                Target Role
                <input
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-2 text-sm outline-none focus:border-[var(--fs-accent)]"
                  placeholder="e.g. Full Stack Software Engineer"
                />
              </label>
            </div>

            <div>
              <p className="text-xs font-medium mb-2">Career Stage (adapts rubric weights & section order)</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {STAGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setCareerStage(opt.value)}
                    className={`rounded-xl border p-3 text-left transition-all ${
                      careerStage === opt.value
                        ? 'border-[var(--fs-accent)] bg-[var(--fs-accent)]/10'
                        : 'border-[var(--fs-border)] bg-[var(--fs-canvas)] hover:border-[var(--fs-text-tertiary)]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold">{opt.label}</span>
                      {careerStage === opt.value && <UserCheck className="size-3.5 text-[var(--fs-accent)]" />}
                    </div>
                    <p className="mt-1 text-[11px] text-[var(--fs-text-secondary)] leading-relaxed">{opt.hint}</p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium mb-2">Starting Template</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {RESUME_TEMPLATES.slice(0, 4).map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setTemplateId(tpl.id)}
                    className={`rounded-xl border px-3 py-2.5 text-left ${
                      templateId === tpl.id
                        ? 'border-[var(--fs-accent)] bg-[var(--fs-accent)]/10'
                        : 'border-[var(--fs-border)] bg-[var(--fs-canvas)]'
                    }`}
                  >
                    <p className="text-xs font-semibold">{tpl.name}</p>
                    <p className="text-[10px] text-[var(--fs-text-tertiary)] mt-0.5">
                      {tpl.atsRecommended ? 'ATS Safe' : tpl.category}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5 text-xs font-medium">
              Full Name
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Priya Nair"
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-2 text-sm outline-none focus:border-[var(--fs-accent)]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium">
              Professional Headline
              <input
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder={targetRole || 'Software Engineer'}
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-2 text-sm outline-none focus:border-[var(--fs-accent)]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium">
              Email Address
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-2 text-sm outline-none focus:border-[var(--fs-accent)]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium">
              Phone
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-2 text-sm outline-none focus:border-[var(--fs-accent)]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium">
              City, Country
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Bengaluru, India"
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-2 text-sm outline-none focus:border-[var(--fs-accent)]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium">
              LinkedIn URL
              <input
                value={linkedin}
                onChange={(e) => setLinkedin(e.target.value)}
                placeholder="linkedin.com/in/username"
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-2 text-sm outline-none focus:border-[var(--fs-accent)]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium sm:col-span-2">
              GitHub / Portfolio URL
              <input
                value={github}
                onChange={(e) => setGithub(e.target.value)}
                placeholder="github.com/username"
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-2 text-sm outline-none focus:border-[var(--fs-accent)]"
              />
            </label>
          </div>
        )}

        {step === 2 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5 text-xs font-medium">
              Degree / Program
              <input
                value={degree}
                onChange={(e) => setDegree(e.target.value)}
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-2 text-sm outline-none focus:border-[var(--fs-accent)]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium">
              Institution / University
              <input
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="NIT Surathkal"
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-2 text-sm outline-none focus:border-[var(--fs-accent)]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium">
              Graduation Date (or Expected)
              <input
                value={graduationDate}
                onChange={(e) => setGraduationDate(e.target.value)}
                placeholder="May 2026"
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-2 text-sm outline-none focus:border-[var(--fs-accent)]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium">
              GPA / Percentage (optional)
              <input
                value={score}
                onChange={(e) => setScore(e.target.value)}
                placeholder="8.9 / 10 CGPA"
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-2 text-sm outline-none focus:border-[var(--fs-accent)]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium sm:col-span-2">
              Relevant Coursework
              <input
                value={coursework}
                onChange={(e) => setCoursework(e.target.value)}
                placeholder="Data Structures, Distributed Systems, Operating Systems, Databases"
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-2 text-sm outline-none focus:border-[var(--fs-accent)]"
              />
            </label>
          </div>
        )}

        {step === 3 && (
          <div className="flex flex-col gap-5">
            <div className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] p-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--fs-text-tertiary)] mb-3">
                {isEarlyCareer ? 'Internship / Campus Role (optional for students)' : 'Primary Experience Entry'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder={isEarlyCareer ? 'Software Engineering Intern' : 'Senior Software Engineer'}
                  className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] px-3 py-2 text-sm outline-none focus:border-[var(--fs-accent)]"
                />
                <input
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Company / Organization"
                  className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] px-3 py-2 text-sm outline-none focus:border-[var(--fs-accent)]"
                />
                <input
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  placeholder="Start (e.g. Jun 2024)"
                  className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] px-3 py-2 text-sm outline-none focus:border-[var(--fs-accent)]"
                />
                <input
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  placeholder="End (e.g. Present)"
                  className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] px-3 py-2 text-sm outline-none focus:border-[var(--fs-accent)]"
                />
                <textarea
                  rows={3}
                  value={expBulletsText}
                  onChange={(e) => setExpBulletsText(e.target.value)}
                  placeholder="One bullet per line — write factual actions & real numbers only (e.g. Built FastAPI billing endpoint serving 4k requests/day)."
                  className="sm:col-span-2 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] px-3 py-2 text-sm outline-none focus:border-[var(--fs-accent)]"
                />
              </div>
            </div>

            <div className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] p-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--fs-text-tertiary)] mb-3">
                Featured Technical / Capstone Project
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={projName}
                  onChange={(e) => setProjName(e.target.value)}
                  placeholder="Project Name"
                  className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] px-3 py-2 text-sm outline-none focus:border-[var(--fs-accent)]"
                />
                <input
                  value={projStack}
                  onChange={(e) => setProjStack(e.target.value)}
                  placeholder="Tech Stack (Next.js, FastAPI, PostgreSQL)"
                  className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] px-3 py-2 text-sm outline-none focus:border-[var(--fs-accent)]"
                />
                <textarea
                  rows={3}
                  value={projBulletsText}
                  onChange={(e) => setProjBulletsText(e.target.value)}
                  placeholder="What did you build, how does it work, and what real outcome can you verify?"
                  className="sm:col-span-2 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] px-3 py-2 text-sm outline-none focus:border-[var(--fs-accent)]"
                />
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 text-xs font-medium">
              Technical Skills (comma separated)
              <input
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-2 text-sm outline-none focus:border-[var(--fs-accent)]"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-medium">
              Professional Summary (leave blank to use grounded draft below, or edit directly)
              <textarea
                rows={3}
                value={summaryDraft}
                onChange={(e) => setSummaryDraft(e.target.value)}
                placeholder={computedSummary}
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-2 text-sm outline-none focus:border-[var(--fs-accent)]"
              />
            </label>

            <div className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--fs-accent)]">
                <Sparkles className="size-3.5" />
                Grounded Section Preview ({careerStage} section priority)
              </div>
              <p className="mt-2 text-xs text-[var(--fs-text-secondary)]">
                <strong className="text-[var(--fs-text-primary)]">{fullName || 'Candidate Name'}</strong> · {targetRole} ·{' '}
                {templateId}
              </p>
              <p className="mt-1.5 text-xs text-[var(--fs-text-secondary)]">{computedSummary}</p>
              <p className="mt-2 text-[11px] text-[var(--fs-text-tertiary)]">
                Every claim comes strictly from fields you entered. After creation, run Enhancer or Analyzer in the editor.
              </p>
            </div>
          </div>
        )}

        {/* Navigation Footer */}
        <div className="mt-6 flex items-center justify-between border-t border-[var(--fs-border)] pt-4">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--fs-border)] px-4 py-2 text-xs font-medium disabled:opacity-40"
          >
            <ArrowLeft className="size-3.5" />
            Previous
          </button>

          {step < steps.length - 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(steps.length - 1, s + 1))}
              className="pressable inline-flex items-center gap-1.5 rounded-full bg-[var(--fs-accent)] px-5 py-2 text-xs font-semibold text-white"
            >
              Continue
              <ArrowRight className="size-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="pressable inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-5 py-2 text-xs font-semibold text-white"
            >
              <FilePlus2 className="size-3.5" />
              Create & Open in Editor
            </button>
          )}
        </div>
      </motion.section>
    </div>
  );
}
