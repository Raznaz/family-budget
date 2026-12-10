'use client';

import { useLogout, useMe } from './hooks';

export function SessionBar() {
  const { data: user } = useMe();
  const logout = useLogout();

  // Nothing to show while loading; a 401 is redirected by the QueryClient.
  if (!user) return null;

  return (
    <div className="flex items-center gap-4 text-sm">
      <span className="text-neutral-600">{user.email}</span>
      <button
        type="button"
        onClick={() => logout.mutate()}
        disabled={logout.isPending}
        className="rounded-md border border-neutral-300 px-3 py-1 font-medium hover:bg-neutral-100 disabled:opacity-50"
      >
        Выйти
      </button>
    </div>
  );
}
