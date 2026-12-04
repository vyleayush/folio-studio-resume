'use client';

import { FileSearch, FileText, LayoutDashboard, Search, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useResumeStore } from '@/store/resume-store';

export function MobileDock() {
  const pathname = usePathname();
  const setCommandOpen = useResumeStore((s) => s.setCommandOpen);

  const items = [
    { href: '/', label: 'Home', icon: LayoutDashboard },
    { href: '/editor', label: 'Editor', icon: FileText },
    { href: '#search', label: 'Search', icon: Search, isSearch: true },
    { href: '/analyzer', label: 'Analyze', icon: FileSearch },
    { href: '/enhancer', label: 'Enhance', icon: Sparkles },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="no-print lg:hidden fixed bottom-2.5 inset-x-2.5 z-40 glass-elevated rounded-2xl px-2 py-1.5 flex items-center justify-around"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);

        if (item.isSearch) {
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Open search"
              className="pressable inline-flex flex-col items-center justify-center min-w-[54px] min-h-[44px] rounded-xl text-[var(--fs-text-secondary)]"
            >
              <Icon className="size-4.5" />
              <span className="text-[10px] mt-0.5 font-medium">{item.label}</span>
            </button>
          );
        }

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`pressable inline-flex flex-col items-center justify-center min-w-[54px] min-h-[44px] rounded-xl ${
              active ? 'text-[var(--fs-accent)] font-semibold' : 'text-[var(--fs-text-secondary)]'
            }`}
          >
            <Icon className="size-4.5" />
            <span className="text-[10px] mt-0.5">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
