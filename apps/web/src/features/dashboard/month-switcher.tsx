'use client';

const monthName = (d: Date) =>
  new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' }).format(
    d,
  );

export function MonthSwitcher({
  month,
  onChange,
}: {
  month: Date;
  onChange: (month: Date) => void;
}) {
  const shift = (delta: number) =>
    onChange(new Date(month.getFullYear(), month.getMonth() + delta, 1));

  return (
    <div className="flex items-center justify-between gap-2">
      <button
        type="button"
        onClick={() => shift(-1)}
        aria-label="Предыдущий месяц"
        className="rounded-full px-3 py-1 text-xl text-brand-700 hover:bg-brand-100"
      >
        ‹
      </button>
      <span className="font-medium text-brand-700 capitalize">
        {monthName(month)}
      </span>
      <button
        type="button"
        onClick={() => shift(1)}
        aria-label="Следующий месяц"
        className="rounded-full px-3 py-1 text-xl text-brand-700 hover:bg-brand-100"
      >
        ›
      </button>
    </div>
  );
}
