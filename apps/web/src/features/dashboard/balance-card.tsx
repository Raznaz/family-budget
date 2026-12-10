import { formatMoney } from './money';

export function BalanceCard({
  balance,
  currency,
}: {
  balance: number;
  currency: string;
}) {
  return (
    <div className="rounded-card bg-brand-500 px-6 py-4 text-center text-white shadow-sm">
      <div className="text-sm opacity-90">Баланс</div>
      <div className="mt-1 text-3xl font-semibold tabular-nums">
        {formatMoney(balance, currency)}
      </div>
    </div>
  );
}
