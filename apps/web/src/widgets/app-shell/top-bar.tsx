'use client';

import { Menu } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { LanguageSwitch } from '@/features/switch-language';
import { ThemeSwitch } from '@/features/switch-theme';
import { ProfileMenu } from './profile-menu';

export function TopBar({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  const t = useTranslations('common');
  const tNav = useTranslations('nav');
  const toggleLabel = collapsed ? tNav('expand') : tNav('collapse');
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-brand-200 bg-surface px-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggle}
          aria-label={toggleLabel}
          title={toggleLabel}
          aria-expanded={!collapsed}
          className="hidden size-10 items-center justify-center rounded-xl text-ink hover:bg-brand-100 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none md:flex"
        >
          <Menu className="size-5" aria-hidden />
        </button>
        <p className="font-display text-lg font-extrabold text-brand-700">
          {t('appName')}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <LanguageSwitch />
        <ThemeSwitch />
        <ProfileMenu />
      </div>
    </header>
  );
}
