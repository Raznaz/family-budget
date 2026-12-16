'use client';

import { ThemeSwitch } from '@/features/switch-theme';
import { ProfileMenu } from './profile-menu';

export function TopBar() {
  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-brand-200 bg-surface px-4 py-2.5 md:px-8">
      <p className="font-display text-lg font-extrabold text-brand-700 md:invisible">
        Семейный бюджет
      </p>
      <div className="flex items-center gap-3">
        <ThemeSwitch />
        <ProfileMenu />
      </div>
    </header>
  );
}
