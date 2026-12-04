'use client';

import { Copy, Download, FileSignature, Sparkles, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useResumeStore } from '@/store/resume-store';

const TONES = [
  { id: 'professional', label: 'Professional' },
  { id: 'executive', label: 'Executive' },
  { id: 'concise', label: 'Concise' },
  { id: 'early-career', label: 'Early-Career Enthusiastic' },
];

export default function CoverLetterPage() {
  const resumes = useResumeStore((s) => s.resumes);
  const activeResumeId = useResumeStore((s) => s.activeResumeId);
  const savedJobs = useResumeStore((s) => s.savedJobs);
  const coverLetters = useResumeStore((s) => s.coverLetters);
  const addCoverLetter = useResumeStore((s) => s.addCoverLetter);
  const deleteCoverLetter = useResumeStore((s) => s.deleteCoverLetter);

  const active = useMemo(() => resumes.find((r) => r.id === activeResumeId) ?? resumes[0], [resumes, activeResumeId]);

  const [company, setCompany] = useState(savedJobs[0]?.company ?? 'Stripe');
  const [roleTitle, setRoleTitle] = useState(savedJobs[0]?.title ?? active?.targetRole ?? 'Software Engineer');
  const [tone, setTone] = useState('professional');
  const [jobDescription, setJobDescription] = useState(savedJobs[0]?.rawText ?? '');
  const [body, setBody] = useState('');
  const [provider, setProvider] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleGenerate = async () => {
    if (!active || !company.trim() || !roleTitle.trim()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/cover-letter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resume: active,
          company: company.trim(),
          roleTitle: roleTitle.trim(),
          tone,
          jobDescription,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { body: string; provider: string; tone: string };
        setBody(data.body);
        setProvider(data.provider);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    if (!body.trim()) return;
    addCoverLetter({
      company: company.trim() || 'Target Company',
      roleTitle: roleTitle.trim() || 'Target Role',
      tone,
      body,
    });
  };

  const handleDownloadTxt = () => {
    if (!body.trim()) return;
    const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Cover_Letter_${company.replace(/\s+/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!active) return null;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Cover Letter Studio</h1>
          <p className="text-xs text-[var(--fs-text-secondary)]">
            Drafts letters anchored in verified achievements from <strong>{active.title}</strong> without generic filler clichés.
          </p>
        </div>
        <button
          type="button"
          onClick={handleGenerate}
          disabled={loading}
          className="pressable inline-flex items-center gap-1.5 rounded-full bg-[var(--fs-accent)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
        >
          <Sparkles className="size-3.5" />
          {loading ? 'Drafting...' : 'Generate Grounded Draft'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-4 rounded-2xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-4 flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-xs font-medium">
            Company Name
            <input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--fs-accent)]"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium">
            Target Role
            <input
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--fs-accent)]"
            />
          </label>
          <div>
            <span className="text-xs font-medium block mb-1.5">Tone</span>
            <div className="grid grid-cols-2 gap-1.5">
              {TONES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTone(t.id)}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-medium text-left ${
                    tone === t.id
                      ? 'border-[var(--fs-accent)] bg-[var(--fs-accent)]/10 text-[var(--fs-accent)]'
                      : 'border-[var(--fs-border)] bg-[var(--fs-canvas)]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <label className="flex flex-col gap-1 text-xs font-medium">
            Optional Job Description Context
            <textarea
              rows={6}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste role responsibilities to sharpen relevance..."
              className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] p-2.5 text-xs outline-none focus:border-[var(--fs-accent)]"
            />
          </label>
        </section>

        <section className="lg:col-span-8 rounded-2xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <FileSignature className="size-4 text-[var(--fs-accent)]" />
              <span>Editable Draft {provider ? `(${provider})` : ''}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!body.trim()}
                onClick={async () => {
                  await navigator.clipboard.writeText(body);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-1.5 text-xs font-medium disabled:opacity-40"
              >
                <Copy className="size-3.5" />
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                disabled={!body.trim()}
                onClick={handleDownloadTxt}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3 py-1.5 text-xs font-medium disabled:opacity-40"
              >
                <Download className="size-3.5" />
                Download TXT
              </button>
              <button
                type="button"
                disabled={!body.trim()}
                onClick={handleSave}
                className="pressable inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
              >
                Save Draft
              </button>
            </div>
          </div>

          <textarea
            rows={15}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Click 'Generate Grounded Draft' to compose a tailored cover letter from your active resume, or write directly here..."
            className="w-full rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] p-4 text-sm leading-relaxed outline-none focus:border-[var(--fs-accent)]"
          />

          {coverLetters.length > 0 && (
            <div className="border-t border-[var(--fs-border)] pt-3">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--fs-text-tertiary)]">
                Saved Cover Letters ({coverLetters.length})
              </span>
              <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                {coverLetters.map((cl) => (
                  <div
                    key={cl.id}
                    className="flex items-center justify-between rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] p-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setCompany(cl.company);
                        setRoleTitle(cl.roleTitle);
                        setTone(cl.tone);
                        setBody(cl.body);
                      }}
                      className="text-left min-w-0"
                    >
                      <p className="truncate text-xs font-semibold">
                        {cl.company} — {cl.roleTitle}
                      </p>
                      <p className="text-[10px] text-[var(--fs-text-tertiary)]">{cl.tone}</p>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete cover letter ${cl.company}`}
                      onClick={() => deleteCoverLetter(cl.id)}
                      className="rounded-lg p-1.5 text-[var(--fs-text-tertiary)] hover:text-rose-500"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
