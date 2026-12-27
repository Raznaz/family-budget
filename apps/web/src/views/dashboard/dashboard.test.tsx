import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError } from '@/shared/api';
import messages from '../../../messages/en.json';
import { Dashboard } from './dashboard';

vi.mock('@/shared/api', async (original) => ({
  ...(await original<typeof import('@/shared/api')>()),
  api: vi.fn(),
}));

const user = { id: 'u1', email: 'a@b.c', name: null, currency: 'EUR' };
const food = { id: 'c1', name: 'Food', type: 'EXPENSE', icon: 'tag' };
const salary = { id: 'c2', name: 'Salary', type: 'INCOME', icon: 'tag' };

const tx = (
  id: string,
  category: typeof food,
  amount: string,
  date: string,
  note: string | null = null,
) => ({
  id,
  amount,
  date,
  note,
  category,
  categoryId: category.id,
  type: category.type,
  createdAt: `${date}T10:00:00.000Z`,
});

const empty = {
  income: { total: '0.00', byCategory: [] },
  expense: { total: '0.00', byCategory: [] },
  balance: '0.00',
};
const january = {
  income: { total: '1000.00', byCategory: [] },
  expense: {
    total: '0.30',
    byCategory: [{ categoryId: 'c1', categoryName: 'Food', amount: '0.30' }],
  },
  balance: '999.70',
};

let fail = false;

function mockApi() {
  vi.mocked(api).mockImplementation((path) => {
    const reply = (value: unknown) => Promise.resolve(value) as Promise<never>;
    if (path === '/auth/me') return reply(user);
    if (fail) return Promise.reject(new ApiError(500, 'boom'));
    const query = new URLSearchParams(path.split('?')[1]);
    if (path.startsWith('/transactions/summary'))
      return reply(query.get('month') === '1' ? january : empty);
    if (query.get('dateFrom') !== '2026-01-01') return reply({ data: [] });
    return reply({
      data:
        query.get('type') === 'EXPENSE'
          ? [
              tx('t4', food, '0.10', '2026-01-04', 'bread'),
              tx('t2', food, '0.20', '2026-01-02'),
              tx('t1', food, '0.00', '2026-01-01', 'oldest'),
            ]
          : [
              tx('t5', salary, '900.00', '2026-01-05'),
              tx('t3', salary, '100.00', '2026-01-03'),
            ],
    });
  });
}

function renderDashboard() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="en" messages={messages}>
        <Dashboard />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

const rows = () =>
  screen.getAllByRole('listitem').map((item) => item.textContent);

describe('Dashboard', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 0, 5, 12));
    fail = false;
    mockApi();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('shows totals with cents, the four latest and the top groups', async () => {
    renderDashboard();
    expect(await screen.findByText('€999.70')).toBeTruthy();
    expect(screen.getByText('+€1,000')).toBeTruthy();
    expect(screen.getByText('−€0.30')).toBeTruthy();
    await waitFor(() =>
      expect(rows()).toEqual([
        'Salary+€900',
        'Food · bread−€0.10',
        'Salary+€100',
        'Food−€0.20',
        'Food€0.30 · 100%',
      ]),
    );
  });

  it('says that a month without transactions is empty', async () => {
    renderDashboard();
    await screen.findByText('€999.70');
    fireEvent.click(screen.getByRole('button', { name: 'Previous month' }));
    await waitFor(() =>
      expect(screen.getAllByText('No transactions this month')).toHaveLength(2),
    );
    // Balance, income and expense: no sign on a zero.
    expect(screen.getAllByText('€0')).toHaveLength(3);
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });

  it('reports a failed load instead of zeros, and retries', async () => {
    fail = true;
    renderDashboard();
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Could not load the month.',
    );
    expect(screen.queryByText('Balance')).toBeNull();
    fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('€999.70')).toBeTruthy();
  });

  it('opens the dialog of the pressed type', async () => {
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    renderDashboard();
    fireEvent.click(await screen.findByRole('button', { name: '+ Income' }));
    expect(screen.getByRole('heading', { name: 'New income' })).toBeTruthy();
  });
});
