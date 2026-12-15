'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useMe } from '@/entities/user';
import { useLogout } from '@/features/logout';
import { CurrencySelect } from '@/features/switch-currency';

const NAV = [
  { href: '/', label: 'Обзор' },
  { href: '/transactions', label: 'Операции' },
  { href: '/categories', label: 'Группы' },
  { href: '/stats', label: 'Статистика' },
] as const;

function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname.startsWith(href);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: user } = useMe();
  const logout = useLogout();

  return (
    <div className="min-h-screen md:grid md:grid-cols-[17rem_1fr]">
      <aside className="hidden flex-col bg-brand-700 p-5 md:sticky md:top-0 md:flex md:h-screen">
        <p className="px-3 py-2 font-display text-2xl leading-tight font-extrabold text-white">
          Семейный
          <br />
          бюджет
        </p>
        <nav aria-label="Разделы" className="mt-6 space-y-1.5">
          {NAV.map(({ href, label }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`block rounded-xl px-4 py-3 font-bold transition-colors ${
                  active
                    ? 'bg-brand-500 text-white'
                    : 'text-nav-text hover:bg-white/10'
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>
        {user && (
          <div className="mt-auto space-y-2 px-3 text-sm text-nav-text">
            <p className="truncate">{user.email}</p>
            <CurrencySelect className="w-full rounded-lg bg-white/10 px-2 py-1.5 font-bold" />
            <button
              type="button"
              onClick={() => logout.mutate()}
              disabled={logout.isPending}
              className="font-bold underline disabled:opacity-50"
            >
              Выйти
            </button>
          </div>
        )}
      </aside>

      <div className="min-w-0 pb-24 md:pb-0">
        <header className="flex items-center justify-between bg-brand-700 px-4 py-3 text-white md:hidden">
          <p className="font-display text-lg font-extrabold">Семейный бюджет</p>
          {user && (
            <div className="flex items-center gap-3">
              <CurrencySelect className="rounded-lg bg-white/10 px-2 py-1 text-sm font-bold" />
              <button
                type="button"
                onClick={() => logout.mutate()}
                disabled={logout.isPending}
                className="text-sm font-bold underline disabled:opacity-50"
              >
                Выйти
              </button>
            </div>
          )}
        </header>
        <main className="mx-auto max-w-5xl p-4 md:p-8">{children}</main>
      </div>

      <nav
        aria-label="Разделы"
        className="fixed inset-x-0 bottom-0 grid grid-cols-4 border-t border-brand-200 bg-surface md:hidden"
      >
        {NAV.map(({ href, label }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`py-3 text-center text-sm font-bold ${
                active ? 'text-brand-500' : 'text-ink-muted'
              }`}
            >
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
