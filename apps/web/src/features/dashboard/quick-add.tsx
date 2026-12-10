const base =
  'flex size-16 items-center justify-center rounded-full border-4 text-4xl leading-none transition-colors disabled:cursor-not-allowed disabled:opacity-60';

// Disabled until the transactions phase wires up the add-transaction form.
export function QuickAdd() {
  return (
    <div className="flex justify-center gap-6">
      <button
        type="button"
        disabled
        aria-label="Добавить расход"
        className={`${base} border-expense text-expense`}
      >
        −
      </button>
      <button
        type="button"
        disabled
        aria-label="Добавить доход"
        className={`${base} border-income text-income`}
      >
        +
      </button>
    </div>
  );
}
