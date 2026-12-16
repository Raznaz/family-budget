'use client';

import { LogOut } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { useMe } from '@/entities/user';
import { useLogout } from '@/features/logout';
import { CurrencySelect } from '@/features/switch-currency';

export function ProfileMenu() {
  const { data: user } = useMe();
  const logout = useLogout();
  const t = useTranslations('profile');
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!user) return null;
  const initial = (user.name || user.email).charAt(0).toUpperCase();

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={t('label')}
        aria-expanded={open}
        aria-haspopup="true"
        className="flex size-9 items-center justify-center rounded-full bg-brand-500 font-bold text-white focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none"
      >
        {initial}
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-72 space-y-3 rounded-card border border-brand-200 bg-surface p-4 shadow-xl">
          <div className="min-w-0">
            {user.name && <p className="truncate font-bold">{user.name}</p>}
            <p className="truncate text-sm text-ink-muted">{user.email}</p>
          </div>
          <label className="block text-sm font-bold text-ink-muted">
            {t('currency')}
            <CurrencySelect className="mt-1 w-full rounded-lg bg-brand-100 px-2 py-1.5 font-bold text-ink" />
          </label>
          <button
            type="button"
            onClick={() => logout.mutate()}
            disabled={logout.isPending}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 font-bold text-expense hover:bg-brand-100 disabled:opacity-50"
          >
            <LogOut className="size-4" aria-hidden />
            {t('logout')}
          </button>
        </div>
      )}
    </div>
  );
}
