'use client';

const monthName = (d: Date) =>
  new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' }).format(
    d,
  );

export function currentMonth() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

export function MonthSwitcher({
  month,
  onChange,
}: {
  month: Date;
  onChange: (month: Date) => void;
}) {
  const shift = (delta: number) =>
    onChange(new Date(month.getFullYear(), month.getMonth() + delta, 1));
  const button =
    'rounded-full px-2.5 py-1 text-xl text-brand-700 hover:bg-brand-100';

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => shift(-1)}
        aria-label="Предыдущий месяц"
        className={button}
      >
        ‹
      </button>
      <h2 className="min-w-36 text-center font-display text-lg font-bold capitalize">
        {monthName(month)}
      </h2>
      <button
        type="button"
        onClick={() => shift(1)}
        aria-label="Следующий месяц"
        className={button}
      >
        ›
      </button>
    </div>
  );
}
