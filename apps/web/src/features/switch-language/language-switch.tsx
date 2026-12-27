'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { LOCALES, type Locale } from '@/i18n/config';
import { setLocaleCookie } from '@/i18n/set-locale';

export function LanguageSwitch() {
  const t = useTranslations('language');
  const locale = useLocale();
  const router = useRouter();

  function change(next: Locale) {
    if (next === locale) return;
    setLocaleCookie(next);
    router.refresh();
  }

  return (
    <div
      role="radiogroup"
      aria-label={t('label')}
      className="flex rounded-full bg-brand-100 p-0.5"
    >
      {LOCALES.map((value) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={locale === value}
          lang={value}
          onClick={() => change(value)}
          className={`h-8 rounded-full px-2.5 text-sm font-bold uppercase transition-colors focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none ${
            locale === value
              ? 'bg-surface text-brand-700 shadow-sm'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          {value}
        </button>
      ))}
    </div>
  );
}
