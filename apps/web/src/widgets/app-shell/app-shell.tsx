'use client';

import { useLocalStorage } from '@/shared/lib';
import { BottomNav } from './bottom-nav';
import { Sidebar } from './sidebar';
import { TopBar } from './top-bar';

export function AppShell({ children }: { children: React.ReactNode }) {
  const [state, setState] = useLocalStorage('sidebar', 'expanded');
  const collapsed = state === 'collapsed';

  return (
    <div className="min-h-screen">
      <TopBar
        collapsed={collapsed}
        onToggle={() => setState(collapsed ? 'expanded' : 'collapsed')}
      />
      <div className="md:flex">
        <Sidebar collapsed={collapsed} />
        <div className="min-w-0 flex-1 pb-24 md:pb-0">
          <main className="mx-auto max-w-5xl p-4 md:p-8">{children}</main>
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
