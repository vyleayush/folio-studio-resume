'use client';

import { ArrowRight, Command, FileText, Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useResumeStore } from '@/store/resume-store';

const COMMANDS = [
  { href: '/', title: 'Dashboard Overview', sub: 'Workspace home & activity' },
  { href: '/editor', title: 'Open Document Editor', sub: '3-panel Apple Pages workspace' },
  { href: '/create', title: 'Guided Resume Assistant', sub: 'Step-by-step creation' },
  { href: '/analyzer', title: 'Analyze Active Resume', sub: 'Rubric breakdown & findings' },
  { href: '/ats', title: 'Check ATS Compatibility', sub: 'Plain-text parser & structural checks' },
  { href: '/enhancer', title: 'AI Diff Enhancer', sub: 'Before & after review without hallucination' },
  { href: '/job-match', title: 'Tailor to Job Description', sub: 'Skill & semantic match' },
  { href: '/templates', title: 'Browse 12 Templates', sub: 'ATS, Classic, Developer, Academic, Creative' },
  { href: '/cover-letter', title: 'Cover Letter Generator', sub: 'Role-specific grounded letter' },
  { href: '/profile', title: 'Career Profile & LinkedIn Tools', sub: 'Master data, Bio & Practice Interview' },
  { href: '/versions', title: 'Version History', sub: 'Compare snapshots & score deltas' },
  { href: '/settings', title: 'Settings & AI Providers', sub: 'Theme, OpenAI/Gemini/Claude/Ollama, Supabase' },
];

export function CommandPalette() {
  const open = useResumeStore((s) => s.commandOpen);
  const setOpen = useResumeStore((s) => s.setCommandOpen);
  const resumes = useResumeStore((s) => s.resumes);
  const setActiveResumeId = useResumeStore((s) => s.setActiveResumeId);

  const router = useRouter();
  const [query, setQuery] = useState('');
  const [idx, setIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 0);
  }, [open]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const resItems = resumes
      .filter((r) => !q || r.title.toLowerCase().includes(q) || r.personal.fullName.toLowerCase().includes(q))
      .map((r) => ({
        id: r.id,
        title: `Open Resume: ${r.title}`,
        sub: `${r.personal.fullName || 'Untitled'} · ${r.templateId}`,
        run: () => {
          setActiveResumeId(r.id);
          router.push('/editor');
        },
        kind: 'resume' as const,
      }));
    const cmdItems = COMMANDS.filter((c) => !q || c.title.toLowerCase().includes(q) || c.sub.toLowerCase().includes(q)).map((c) => ({
      id: c.href,
      title: c.title,
      sub: c.sub,
      run: () => router.push(c.href),
      kind: 'cmd' as const,
    }));
    return [...resItems, ...cmdItems].slice(0, 12);
  }, [query, resumes, setActiveResumeId, router]);

  if (!open) return null;

  const exec = (fn: () => void) => {
    setOpen(false);
    setQuery('');
    fn();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={() => setOpen(false)}
      className="no-print fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/55 backdrop-blur-sm"
    >
      <div onClick={(e) => e.stopPropagation()} className="glass-elevated w-full max-w-xl rounded-3xl overflow-hidden shadow-2xl">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--fs-border)]">
          <Search className="size-4.5 text-[var(--fs-accent)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setIdx((i) => Math.min(items.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setIdx((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter' && items[idx]) {
                e.preventDefault();
                exec(items[idx].run);
              }
            }}
            placeholder="Search resumes, templates, analyzer, ATS check, exports..."
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-[var(--fs-text-muted)]"
          />
        </div>
        <div className="max-h-[55vh] overflow-y-auto p-2 flex flex-col gap-0.5">
          {items.map((item, i) => (
            <button
              key={item.id}
              type="button"
              onClick={() => exec(item.run)}
              onMouseEnter={() => setIdx(i)}
              className={`w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-xs ${
                i === idx ? 'bg-[var(--fs-accent)]/15 text-[var(--fs-text)]' : 'text-[var(--fs-text-secondary)]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {item.kind === 'resume' ? (
                  <FileText className="size-4 text-[var(--fs-accent)] shrink-0" />
                ) : (
                  <Command className="size-4 text-[var(--fs-text-muted)] shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="font-semibold text-[var(--fs-text)] truncate">{item.title}</div>
                  <div className="text-[11px] text-[var(--fs-text-muted)] truncate">{item.sub}</div>
                </div>
              </div>
              <ArrowRight className="size-3.5 shrink-0 opacity-60" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
