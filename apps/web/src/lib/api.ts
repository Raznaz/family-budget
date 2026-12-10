// The browser always talks to its own origin; next.config.ts rewrites /api/*
// to the Nest API, which keeps the auth cookie first-party.

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type Options = { method?: string; body?: unknown };

export async function api<T>(
  path: string,
  { method = 'GET', body }: Options = {},
): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    credentials: 'same-origin',
    headers:
      body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw new ApiError(res.status, await readMessage(res));
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

async function readMessage(res: Response) {
  try {
    const { message } = (await res.json()) as { message?: string | string[] };
    if (Array.isArray(message)) return message.join('; ');
    if (message) return message;
  } catch {
    // Non-JSON error body: fall through to the status text.
  }
  return res.statusText;
}

const AUTH_PATHS = ['/login', '/register'];
let redirecting = false;

// Called for any 401 on an app page. The logout call drops a stale cookie
// first; otherwise proxy.ts would bounce /login straight back to / and loop.
export function redirectToLogin() {
  if (redirecting || AUTH_PATHS.includes(window.location.pathname)) return;
  redirecting = true;
  void fetch('/api/auth/logout', { method: 'POST' }).finally(() =>
    window.location.replace('/login'),
  );
}
