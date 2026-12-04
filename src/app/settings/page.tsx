'use client';

import { Cloud, Cpu, Monitor, Moon, RotateCcw, ShieldCheck, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { useResumeStore } from '@/store/resume-store';
import type { ThemeMode } from '@/types/resume';

interface HealthStatus {
  status: string;
  service: string;
  ai?: {
    provider?: string;
    model?: string;
    ocrAvailable?: boolean;
    note?: string;
  };
}

export default function SettingsPage() {
  const theme = useResumeStore((s) => s.theme);
  const setTheme = useResumeStore((s) => s.setTheme);
  const reducedMotion = useResumeStore((s) => s.reducedMotion);
  const setReducedMotion = useResumeStore((s) => s.setReducedMotion);
  const resetLocalWorkspace = useResumeStore((s) => s.resetLocalWorkspace);

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [authStatus, setAuthStatus] = useState<string | null>(null);
  const [resetDone, setResetDone] = useState(false);

  const supabaseEnabled = isSupabaseConfigured();

  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: HealthStatus | null) => {
        if (active && data) setHealth(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleMagicLink = async () => {
    const client = createSupabaseBrowserClient();
    if (!client || !emailInput.trim()) return;
    const { error } = await client.auth.signInWithOtp({ email: emailInput.trim() });
    setAuthStatus(error ? error.message : 'Magic link sent — check your inbox.');
  };

  const themes: { id: ThemeMode; label: string; icon: typeof Moon }[] = [
    { id: 'dark', label: 'Dark Studio', icon: Moon },
    { id: 'light', label: 'Light Daylight', icon: Sun },
    { id: 'system', label: 'System Auto', icon: Monitor },
  ];

  return (
    <div className="flex flex-col gap-5 max-w-4xl">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">Settings, Providers & Storage</h1>
        <p className="text-xs text-[var(--fs-text-secondary)]">
          Manage appearance, motion accessibility, engine telemetry, and local IndexedDB or Supabase storage.
        </p>
      </div>

      {/* Appearance & Motion */}
      <section className="rounded-2xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 flex flex-col gap-4">
        <h2 className="text-sm font-semibold">Appearance & Motion Physics</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {themes.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTheme(t.id)}
                className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                  theme === t.id
                    ? 'border-[var(--fs-accent)] bg-[var(--fs-accent)]/10 text-[var(--fs-accent)]'
                    : 'border-[var(--fs-border)] bg-[var(--fs-canvas)]'
                }`}
              >
                <Icon className="size-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <label className="flex items-center justify-between rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] p-3.5 cursor-pointer">
          <div>
            <p className="text-xs font-semibold">Reduced Motion Mode</p>
            <p className="text-[11px] text-[var(--fs-text-secondary)]">
              Replaces spring physics and ambient chrome blur transitions with crisp instant fades.
            </p>
          </div>
          <input
            type="checkbox"
            checked={reducedMotion}
            onChange={(e) => setReducedMotion(e.target.checked)}
            className="size-4 accent-[var(--fs-accent)]"
          />
        </label>
      </section>

      {/* Engine & AI Provider Status */}
      <section className="rounded-2xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 flex flex-col gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Cpu className="size-4 text-[var(--fs-accent)]" />
          <h2>Analysis & AI Engine Telemetry</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] p-3">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--fs-text-tertiary)]">
              Active Backend
            </span>
            <p className="mt-1 font-semibold">{health?.service ?? 'Checking...'}</p>
          </div>
          <div className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] p-3">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--fs-text-tertiary)]">
              Rewrite Provider
            </span>
            <p className="mt-1 font-semibold">{health?.ai?.provider ?? 'deterministic-local'}</p>
          </div>
          <div className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-canvas)] p-3">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--fs-text-tertiary)]">
              Factuality Policy
            </span>
            <p className="mt-1 font-semibold text-emerald-500 flex items-center gap-1">
              <ShieldCheck className="size-3.5" /> Zero Fabrication
            </p>
          </div>
        </div>
        {health?.ai?.note && <p className="text-xs text-[var(--fs-text-secondary)]">{health.ai.note}</p>}
      </section>

      {/* Storage & Auth */}
      <section className="rounded-2xl border border-[var(--fs-border)] bg-[var(--fs-surface)] p-5 flex flex-col gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Cloud className="size-4 text-[var(--fs-accent)]" />
          <h2>Persistence & Cloud Sync</h2>
        </div>
        {supabaseEnabled ? (
          <div className="flex flex-col gap-2">
            <p className="text-xs text-emerald-500 font-medium">Supabase Cloud Sync Configured</p>
            <div className="flex flex-wrap gap-2">
              <input
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="you@domain.com for magic-link sync"
                className="rounded-full border border-[var(--fs-border)] bg-[var(--fs-canvas)] px-3.5 py-2 text-xs outline-none focus:border-[var(--fs-accent)]"
              />
              <button
                type="button"
                onClick={handleMagicLink}
                className="pressable rounded-full bg-[var(--fs-accent)] px-4 py-2 text-xs font-semibold text-white"
              >
                Sign In with Magic Link
              </button>
            </div>
            {authStatus && <p className="text-xs text-[var(--fs-text-secondary)]">{authStatus}</p>}
          </div>
        ) : (
          <p className="text-xs text-[var(--fs-text-secondary)]">
            Running in local-first IndexedDB storage mode. Add <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to enable optional cloud backup.
          </p>
        )}

        <div className="border-t border-[var(--fs-border)] pt-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold">Reset Local Workspace</p>
            <p className="text-[11px] text-[var(--fs-text-secondary)]">
              Restores starter sample resume and clears locally stored drafts from IndexedDB.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              resetLocalWorkspace();
              setResetDone(true);
              setTimeout(() => setResetDone(false), 2000);
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-500/20"
          >
            <RotateCcw className="size-3.5" />
            {resetDone ? 'Workspace Reset' : 'Reset Local Data'}
          </button>
        </div>
      </section>
    </div>
  );
}
