'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { isActive, NAV } from './nav';

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Разделы"
      className="fixed inset-x-0 bottom-0 grid grid-cols-4 border-t border-brand-200 bg-surface md:hidden"
    >
      {NAV.map(({ href, label, Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={`flex flex-col items-center gap-0.5 py-2 text-xs font-bold ${
              active ? 'text-brand-500' : 'text-ink-muted'
            }`}
          >
            <Icon className="size-5" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
