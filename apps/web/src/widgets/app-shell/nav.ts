import { ArrowLeftRight, ChartPie, LayoutDashboard, Tags } from 'lucide-react';

export const NAV = [
  { href: '/', id: 'dashboard', Icon: LayoutDashboard },
  { href: '/transactions', id: 'transactions', Icon: ArrowLeftRight },
  { href: '/categories', id: 'categories', Icon: Tags },
  { href: '/stats', id: 'stats', Icon: ChartPie },
] as const;

export function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname.startsWith(href);
}
