'use client';

import { Monitor, Moon, Search, Settings, Sun, User } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { SPRINGS } from '@/lib/motion';
import { useResumeStore } from '@/store/resume-store';
import type { ThemeMode } from '@/types/resume';

const NAV_ITEMS = [
  { href: '/', label: 'Home' },
  { href: '/create', label: 'Create' },
  { href: '/analyzer', label: 'Analyze' },
  { href: '/resumes', label: 'My Resumes' },
];

export function TopNav() {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const theme = useResumeStore((s) => s.theme);
  const setTheme = useResumeStore((s) => s.setTheme);
  const reducedMotion = useResumeStore((s) => s.reducedMotion);
  const setReducedMotion = useResumeStore((s) => s.setReducedMotion);
  const setCommandOpen = useResumeStore((s) => s.setCommandOpen);

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, []);

  const isRouteActive = (href: string) => {
    if (href === '/') return pathname === '/';
    if (href === '/create' && pathname === '/editor') return false;
    return pathname.startsWith(href);
  };

  return (
    <header className="no-print relative z-40 pt-3 px-3 sm:px-6 pointer-events-none">
      <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
        {/* Brand */}
        <Link
          href="/"
          className="pointer-events-auto glass-clear rounded-full px-3.5 py-2 text-[13px] font-semibold tracking-tight text-[var(--fs-text)] hover:opacity-90 transition-opacity"
        >
          FolioStudio
        </Link>

        {/* Primary 4-item floating Liquid Glass nav */}
        <nav
          aria-label="Primary navigation"
          className="pointer-events-auto hidden md:flex items-center gap-0.5 glass-frosted rounded-full p-1"
        >
          {NAV_ITEMS.map((item) => {
            const active = isRouteActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative px-4 py-1.5 rounded-full text-[13px] font-medium transition-colors ${
                  active ? 'text-[var(--fs-text)]' : 'text-[var(--fs-text-secondary)] hover:text-[var(--fs-text)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={reduce ? undefined : 'top-nav-pill'}
                    transition={SPRINGS.navIndicator}
                    className="absolute inset-0 rounded-full bg-[var(--fs-surface)] shadow-sm"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Compact Settings & Search controls */}
        <div ref={menuRef} className="pointer-events-auto relative flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            aria-label="Search workspace"
            title="Search (Ctrl+K)"
            className="pressable glass-clear inline-flex size-9 items-center justify-center rounded-full text-[var(--fs-text-secondary)] hover:text-[var(--fs-text)]"
          >
            <Search className="size-4" />
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Settings and profile"
            aria-expanded={menuOpen}
            className="pressable glass-clear inline-flex size-9 items-center justify-center rounded-full text-[var(--fs-text-secondary)] hover:text-[var(--fs-text)]"
          >
            <Settings className="size-4" />
          </button>

          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
                transition={SPRINGS.snappy}
                style={{ transformOrigin: 'top right' }}
                className="absolute right-0 top-11 w-64 glass-elevated rounded-2xl p-3 flex flex-col gap-2.5 text-xs"
              >
                <div>
                  <div className="text-[11px] font-medium text-[var(--fs-text-secondary)] px-1 mb-1.5">Theme</div>
                  <div className="grid grid-cols-3 gap-1 rounded-xl bg-black/5 dark:bg-white/5 p-1">
                    {(
                      [
                        { id: 'light', label: 'Light', icon: Sun },
                        { id: 'dark', label: 'Dark', icon: Moon },
                        { id: 'system', label: 'Auto', icon: Monitor },
                      ] as { id: ThemeMode; label: string; icon: typeof Sun }[]
                    ).map((t) => {
                      const Icon = t.icon;
                      const active = theme === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setTheme(t.id)}
                          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 font-medium transition-colors ${
                            active ? 'bg-[var(--fs-surface)] text-[var(--fs-text)] shadow-xs' : 'text-[var(--fs-text-secondary)]'
                          }`}
                        >
                          <Icon className="size-3.5" />
                          <span>{t.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="flex items-center justify-between px-1.5 py-1 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer">
                  <span>Reduced Motion</span>
                  <input
                    type="checkbox"
                    checked={reducedMotion}
                    onChange={(e) => setReducedMotion(e.target.checked)}
                    className="size-3.5 accent-[var(--fs-accent)]"
                  />
                </label>

                <div className="border-t border-[var(--fs-border)] pt-2 flex flex-col gap-0.5">
                  <Link
                    href="/profile"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-black/5 dark:hover:bg-white/5"
                  >
                    <User className="size-3.5 text-[var(--fs-text-secondary)]" />
                    <span>Career Profile</span>
                  </Link>
                  <Link
                    href="/settings"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-black/5 dark:hover:bg-white/5"
                  >
                    <Settings className="size-3.5 text-[var(--fs-text-secondary)]" />
                    <span>All Settings & Storage</span>
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
