'use client';

import { ArrowRight, FilePlus2, FileUp } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { UploadZone } from '@/components/resume/upload-zone';
import { SPRINGS } from '@/lib/motion';
import { useResumeStore } from '@/store/resume-store';

export default function CreateResumePage() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const createResume = useResumeStore((s) => s.createResume);

  const [mode, setMode] = useState<'scratch' | 'import'>('scratch');
  const [fullName, setFullName] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [link, setLink] = useState('');

  const handleStartScratch = (skipDetails = false) => {
    const roleClean = targetRole.trim() || 'Software Engineer';
    const nameClean = fullName.trim();
    createResume({
      title: nameClean ? `${nameClean} — ${roleClean}` : `${roleClean} Resume`,
      targetRole: roleClean,
      templateId: 'classic-ats',
      personal: {
        fullName: skipDetails ? '' : nameClean,
        headline: skipDetails ? '' : roleClean,
        email: skipDetails ? '' : email.trim(),
        phone: skipDetails ? '' : phone.trim(),
        location: skipDetails ? '' : location.trim(),
        linkedin: skipDetails ? '' : link.trim(),
        github: '',
        portfolio: '',
      },
      summary: '',
      experience: [],
      education: [],
      projects: [],
      technicalSkills: [],
      softSkills: [],
      certifications: [],
      achievements: [],
      languages: [],
      publications: [],
      volunteer: [],
    });
    router.push('/editor');
  };

  return (
    <div className="max-w-2xl mx-auto pt-4 sm:pt-8 flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Create resume</h1>
        <p className="text-sm text-[var(--fs-text-secondary)] mt-1">
          Start with a clean document or import an existing resume.
        </p>
      </div>

      {/* Clean 2-option segmented selector */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[var(--fs-surface)] p-1.5">
        <button
          type="button"
          onClick={() => setMode('scratch')}
          className={`relative flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-medium transition-colors ${
            mode === 'scratch' ? 'text-[var(--fs-text)]' : 'text-[var(--fs-text-secondary)]'
          }`}
        >
          {mode === 'scratch' && (
            <motion.span
              layoutId={reduce ? undefined : 'create-mode-pill'}
              transition={SPRINGS.navIndicator}
              className="absolute inset-0 rounded-xl bg-[var(--fs-bg)] shadow-xs"
            />
          )}
          <FilePlus2 className="relative z-10 size-4" />
          <span className="relative z-10">Start from scratch</span>
        </button>

        <button
          type="button"
          onClick={() => setMode('import')}
          className={`relative flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-medium transition-colors ${
            mode === 'import' ? 'text-[var(--fs-text)]' : 'text-[var(--fs-text-secondary)]'
          }`}
        >
          {mode === 'import' && (
            <motion.span
              layoutId={reduce ? undefined : 'create-mode-pill'}
              transition={SPRINGS.navIndicator}
              className="absolute inset-0 rounded-xl bg-[var(--fs-bg)] shadow-xs"
            />
          )}
          <FileUp className="relative z-10 size-4" />
          <span className="relative z-10">Import existing resume</span>
        </button>
      </div>

      {mode === 'scratch' ? (
        <motion.div
          key="scratch"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRINGS.snappy}
          className="rounded-2xl bg-[var(--fs-surface)] p-5 sm:p-6 flex flex-col gap-4"
        >
          <div className="text-sm font-medium">Personal details</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="flex flex-col gap-1 text-xs text-[var(--fs-text-secondary)]">
              Full name
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Priya Nair"
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-bg)] px-3 py-2 text-sm text-[var(--fs-text)] outline-none focus:border-[var(--fs-accent)]"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-[var(--fs-text-secondary)]">
              Target role
              <input
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="Product Designer"
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-bg)] px-3 py-2 text-sm text-[var(--fs-text)] outline-none focus:border-[var(--fs-accent)]"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-[var(--fs-text-secondary)]">
              Email
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-bg)] px-3 py-2 text-sm text-[var(--fs-text)] outline-none focus:border-[var(--fs-accent)]"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-[var(--fs-text-secondary)]">
              Phone
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 555 234 5678"
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-bg)] px-3 py-2 text-sm text-[var(--fs-text)] outline-none focus:border-[var(--fs-accent)]"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-[var(--fs-text-secondary)]">
              Location
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City, Country"
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-bg)] px-3 py-2 text-sm text-[var(--fs-text)] outline-none focus:border-[var(--fs-accent)]"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-[var(--fs-text-secondary)]">
              LinkedIn or Portfolio
              <input
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="linkedin.com/in/username"
                className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-bg)] px-3 py-2 text-sm text-[var(--fs-text)] outline-none focus:border-[var(--fs-accent)]"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => handleStartScratch(true)}
              className="text-xs text-[var(--fs-text-secondary)] hover:text-[var(--fs-text)]"
            >
              Skip for now
            </button>
            <button
              type="button"
              onClick={() => handleStartScratch(false)}
              className="pressable inline-flex items-center gap-1.5 rounded-full bg-[var(--fs-accent)] px-5 py-2.5 text-xs font-medium text-white"
            >
              Open Editor
              <ArrowRight className="size-3.5" />
            </button>
          </div>
        </motion.div>
      ) : (
        <motion.div
          key="import"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRINGS.snappy}
        >
          <UploadZone onUploaded={() => router.push('/editor')} />
        </motion.div>
      )}
    </div>
  );
}
