import Link from 'next/link';

export const cardClass =
  'rounded-card border border-brand-200 bg-surface p-5 shadow-sm';

export function Card({
  title,
  children,
  className = '',
}: {
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`${cardClass} ${className}`}>
      {title && (
        <h2 className="mb-3 font-display text-lg font-bold">{title}</h2>
      )}
      {children}
    </section>
  );
}

export function PageHeader({
  children,
  actions,
}: {
  children: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">{children}</div>
      {actions && <div className="flex gap-3">{actions}</div>}
    </div>
  );
}

const buttonBase =
  'inline-flex items-center justify-center rounded-xl px-5 py-2.5 font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50';
export const primaryButton = `${buttonBase} bg-brand-500 text-white hover:bg-brand-600`;
export const secondaryButton = `${buttonBase} bg-brand-100 text-ink hover:bg-brand-200`;

export function LinkButton({
  href,
  variant = 'primary',
  children,
}: {
  href: string;
  variant?: 'primary' | 'secondary';
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={variant === 'primary' ? primaryButton : secondaryButton}
    >
      {children}
    </Link>
  );
}

// Share of a total, drawn as a bar. The percentage is printed next to it
// wherever it is used, so colour is never the only signal.
export function ShareBar({ percent }: { percent: number }) {
  return (
    <div
      role="presentation"
      className="h-2.5 overflow-hidden rounded-full bg-track"
    >
      <div
        className="h-full rounded-full bg-brand-500"
        style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
      />
    </div>
  );
}

export function DemoNote() {
  return (
    <p className="mt-6 text-center text-xs text-ink-muted">
      Демо-данные: реальные появятся в фазах categories, transactions и
      monthly-summary
    </p>
  );
}
