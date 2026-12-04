'use client';

import { CommandPalette } from '@/components/shell/command-palette';
import { DynamicIsland } from '@/components/shell/dynamic-island';
import { MobileDock } from '@/components/shell/mobile-dock';
import { DesktopSidebar } from '@/components/shell/sidebar';

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh w-full flex bg-[var(--fs-bg)] text-[var(--fs-text)]">
      <DesktopSidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <main className="flex-1 min-w-0 px-3 sm:px-6 pt-4 pb-24 lg:pb-8 max-w-[1920px] w-full mx-auto">
          {children}
        </main>
      </div>
      <MobileDock />
      <DynamicIsland />
      <CommandPalette />
    </div>
  );
}
