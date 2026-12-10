import { SessionBar } from '@/features/auth/session-bar';
import { Dashboard } from '@/features/dashboard/dashboard';

export default function HomePage() {
  return (
    <>
      <header className="bg-brand-500 text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 md:px-8">
          <h1 className="text-xl font-semibold italic">Family Budget</h1>
          <SessionBar />
        </div>
      </header>
      <main>
        <Dashboard />
      </main>
    </>
  );
}
