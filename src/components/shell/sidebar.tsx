'use client';

import {
  Briefcase,
  CheckCircle2,
  FilePlus2,
  FileSearch,
  Files,
  FileText,
  History,
  LayoutDashboard,
  LayoutTemplate,
  Mail,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sparkles,
  Target,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SPRINGS } from '@/lib/motion';
import { useResumeStore } from '@/store/resume-store';

const GROUPS = [
  {
    label: 'Workspace',
    items: [
      { href: '/', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/resumes', label: 'My Resumes', icon: Files },
      { href: '/editor', label: 'Resume Editor', icon: FileText },
      { href: '/create', label: 'Create Guided', icon: FilePlus2 },
    ],
  },
  {
    label: 'Optimize',
    items: [
      { href: '/analyzer', label: 'Resume Analyzer', icon: FileSearch },
      { href: '/enhancer', label: 'Diff Enhancer', icon: Sparkles },
      { href: '/ats', label: 'ATS Checker', icon: CheckCircle2 },
      { href: '/job-match', label: 'Job Match', icon: Target },
    ],
  },
  {
    label: 'Library & Tools',
    items: [
      { href: '/templates', label: 'Templates (12)', icon: LayoutTemplate },
      { href: '/cover-letter', label: 'Cover Letter', icon: Mail },
      { href: '/profile', label: 'Career Profile', icon: Briefcase },
      { href: '/versions', label: 'Version History', icon: History },
      { href: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export function DesktopSidebar() {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const collapsed = useResumeStore((s) => s.sidebarCollapsed);
  const setCollapsed = useResumeStore((s) => s.setSidebarCollapsed);
  const setCommandOpen = useResumeStore((s) => s.setCommandOpen);

  return (
    <aside
      aria-label="Workspace navigation"
      style={{ width: collapsed ? 72 : 234 }}
      className="no-print hidden lg:flex shrink-0 flex-col h-[calc(100dvh-20px)] sticky top-2.5 ml-2.5 my-2.5 glass-frosted rounded-3xl p-2.5 select-none transition-[width] duration-200 ease-[var(--ease-out-expo)]"
    >
      <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between'} px-2 py-1.5 mb-2`}>
        {!collapsed && (
          <Link href="/" className="min-w-0">
            <div className="text-[14px] font-semibold tracking-tight leading-none truncate">FolioStudio</div>
            <div className="text-[10px] text-[var(--fs-text-muted)] mt-0.5">Document Engineering</div>
          </Link>
        )}
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="pressable inline-flex size-8 items-center justify-center rounded-xl text-[var(--fs-text-secondary)] hover:bg-black/5 dark:hover:bg-white/10"
        >
          {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
        </button>
      </div>

      {!collapsed && (
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="pressable mb-3 flex items-center justify-between gap-2 rounded-xl bg-black/5 dark:bg-white/10 border border-[var(--fs-border)] px-3 py-1.5 text-xs text-[var(--fs-text-secondary)]"
        >
          <span className="inline-flex items-center gap-1.5">
            <Search className="size-3.5" />
            Search...
          </span>
          <kbd className="text-[10px] text-[var(--fs-text-muted)]">Ctrl+K</kbd>
        </button>
      )}

      <nav className="flex-1 overflow-y-auto no-scrollbar flex flex-col gap-3">
        {GROUPS.map((g) => (
          <div key={g.label} className="flex flex-col gap-0.5">
            {!collapsed && (
              <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--fs-text-muted)]">
                {g.label}
              </div>
            )}
            {g.items.map(({ href, label, icon: Icon }) => {
              const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  title={collapsed ? label : undefined}
                  className={`relative flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[12.5px] font-medium transition-colors ${
                    collapsed ? 'justify-center' : ''
                  } ${active ? 'text-[var(--fs-text)]' : 'text-[var(--fs-text-secondary)] hover:text-[var(--fs-text)]'}`}
                >
                  {active && (
                    <motion.span
                      layoutId={reduce ? undefined : 'fs-sidebar-pill'}
                      transition={SPRINGS.navIndicator}
                      className="absolute inset-0 rounded-xl bg-black/8 dark:bg-white/12 border border-[var(--fs-border)] -z-10"
                    />
                  )}
                  <Icon className={`size-4 shrink-0 ${active ? 'text-[var(--fs-accent)]' : ''}`} />
                  {!collapsed && <span className="truncate">{label}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}
