'use client';

import { useTranslations } from 'next-intl';
import { LanguageSwitch } from '@/features/switch-language';
import { ThemeSwitch } from '@/features/switch-theme';
import { ProfileMenu } from './profile-menu';

export function TopBar() {
  const t = useTranslations('common');
  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-brand-200 bg-surface px-4 py-2.5 md:px-8">
      <p className="font-display text-lg font-extrabold text-brand-700 md:invisible">
        {t('appName')}
      </p>
      <div className="flex items-center gap-3">
        <LanguageSwitch />
        <ThemeSwitch />
        <ProfileMenu />
      </div>
    </header>
  );
}
