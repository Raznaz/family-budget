import { ArrowLeftRight, ChartPie, LayoutDashboard, Tags } from 'lucide-react';

export const NAV = [
  { href: '/', label: 'Обзор', Icon: LayoutDashboard },
  { href: '/transactions', label: 'Операции', Icon: ArrowLeftRight },
  { href: '/categories', label: 'Группы', Icon: Tags },
  { href: '/stats', label: 'Статистика', Icon: ChartPie },
] as const;

export function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname.startsWith(href);
}
