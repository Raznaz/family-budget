'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { isActive, NAV } from './nav';

export function Sidebar({ collapsed }: { collapsed: boolean }) {
  const pathname = usePathname();
  const t = useTranslations('nav');

  return (
    <aside
      className={`hidden flex-col bg-sidebar p-3 transition-[width] duration-200 md:sticky md:top-14 md:flex md:h-[calc(100vh-3.5rem)] ${
        collapsed ? 'w-[4.5rem]' : 'w-64'
      }`}
    >
      <nav aria-label={t('sections')} className="space-y-1.5">
        {NAV.map(({ href, id, Icon }) => {
          const label = t(id);
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              aria-label={collapsed ? label : undefined}
              title={collapsed ? label : undefined}
              className={`flex items-center gap-3 rounded-xl py-3 font-bold transition-colors focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none ${
                collapsed ? 'justify-center' : 'px-4'
              } ${
                active
                  ? 'bg-brand-500 text-white'
                  : 'text-nav-text hover:bg-white/10'
              }`}
            >
              <Icon className="size-5 shrink-0" aria-hidden />
              {!collapsed && <span className="truncate">{label}</span>}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
