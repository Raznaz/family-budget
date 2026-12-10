import { TransactionForm } from '@/features/transactions/transaction-form';

export default async function NewTransactionPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type } = await searchParams;
  return (
    <TransactionForm initialType={type === 'income' ? 'INCOME' : 'EXPENSE'} />
  );
}
