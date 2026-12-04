'use client';

import { FilePlus2, FileSearch, FolderOpen, Home } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SPRINGS } from '@/lib/motion';

const ITEMS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/create', label: 'Create', icon: FilePlus2 },
  { href: '/analyzer', label: 'Analyze', icon: FileSearch },
  { href: '/resumes', label: 'My Resumes', icon: FolderOpen },
];

export function MobileDock() {
  const pathname = usePathname();
  const reduce = useReducedMotion();

  return (
    <nav
      aria-label="Mobile navigation"
      className="no-print md:hidden fixed bottom-3 inset-x-3 z-40 glass-elevated rounded-2xl px-2 py-1.5 flex items-center justify-around"
    >
      {ITEMS.map((item) => {
        const Icon = item.icon;
        const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`relative pressable inline-flex flex-col items-center justify-center min-w-[64px] min-h-[44px] rounded-xl px-2 ${
              active ? 'text-[var(--fs-accent)] font-semibold' : 'text-[var(--fs-text-secondary)]'
            }`}
          >
            {active && (
              <motion.span
                layoutId={reduce ? undefined : 'mobile-dock-pill'}
                transition={SPRINGS.navIndicator}
                className="absolute inset-0 rounded-xl bg-[var(--fs-accent)]/10"
              />
            )}
            <Icon className="relative z-10 size-4.5" />
            <span className="relative z-10 text-[10px] mt-0.5">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
