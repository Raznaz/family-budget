import { TransactionForm } from '@/features/add-transaction';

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
