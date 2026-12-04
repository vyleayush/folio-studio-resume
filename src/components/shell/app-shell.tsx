'use client';

import { CommandPalette } from '@/components/shell/command-palette';
import { DynamicIsland } from '@/components/shell/dynamic-island';
import { MobileDock } from '@/components/shell/mobile-dock';
import { TopNav } from '@/components/shell/top-nav';

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh w-full flex flex-col bg-[var(--fs-bg)] text-[var(--fs-text)]">
      <TopNav />
      <main className="flex-1 min-w-0 px-3 sm:px-6 pt-6 pb-24 md:pb-12 max-w-[1600px] w-full mx-auto">
        {children}
      </main>
      <MobileDock />
      <DynamicIsland />
      <CommandPalette />
    </div>
  );
}
