import { SessionBar } from '@/features/auth/session-bar';

export default function HomePage() {
  return (
    <main className="mx-auto max-w-3xl p-8">
      <header className="flex items-start justify-between gap-4">
        <h1 className="text-2xl font-semibold">Family Budget</h1>
        <SessionBar />
      </header>
      <p className="mt-2 text-neutral-600">
        Категории, доходы и расходы, сводка за месяц.
      </p>
    </main>
  );
}
