'use client';

import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { isActive, NAV } from './nav';

export function Sidebar({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  const pathname = usePathname();
  const t = useTranslations('nav');
  const tCommon = useTranslations('common');
  const Toggle = collapsed ? PanelLeftOpen : PanelLeftClose;
  const toggleLabel = collapsed ? t('expand') : t('collapse');

  return (
    <aside
      className={`hidden flex-col bg-sidebar p-3 transition-[width] duration-200 md:sticky md:top-0 md:flex md:h-screen ${
        collapsed ? 'w-[4.5rem]' : 'w-64'
      }`}
    >
      <div
        className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between pl-3'}`}
      >
        {!collapsed && (
          <p className="font-display text-xl leading-tight font-extrabold text-white">
            {tCommon('appName')}
          </p>
        )}
        <button
          type="button"
          onClick={onToggle}
          aria-label={toggleLabel}
          title={toggleLabel}
          aria-expanded={!collapsed}
          className="flex size-10 items-center justify-center rounded-xl text-nav-text hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
        >
          <Toggle className="size-5" aria-hidden />
        </button>
      </div>
      <nav aria-label={t('sections')} className="mt-6 space-y-1.5">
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
