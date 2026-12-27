import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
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
const category = (id: string, name: string, type = 'EXPENSE') => ({
  id,
  name,
  type,
  icon: 'tag',
  color: null,
});
const food = category('c1', 'Food');
const home = category('c3', 'Home');
const fun = category('c4', 'Fun');
const salary = category('c2', 'Salary', 'INCOME');

const tx = (
  id: string,
  of: typeof food,
  amount: string,
  date: string,
  note: string | null = null,
) => ({
  id,
  amount,
  date,
  note,
  category: of,
  categoryId: of.id,
  type: of.type,
  createdAt: `${date}T10:00:00.000Z`,
});

const group = (of: typeof food, amount: string) => ({
  categoryId: of.id,
  categoryName: of.name,
  amount,
});

const empty = {
  income: { total: '0.00', byCategory: [] },
  expense: { total: '0.00', byCategory: [] },
  balance: '0.00',
};
const january = {
  income: { total: '1000.00', byCategory: [group(salary, '1000.00')] },
  expense: {
    total: '40.30',
    byCategory: [group(home, '40.00'), group(food, '0.30')],
  },
  balance: '959.70',
};
const expenses = [
  tx('t4', food, '0.10', '2026-01-04', 'bread'),
  tx('t2', food, '0.20', '2026-01-02'),
  tx('t1', home, '40.00', '2026-01-01', 'rent'),
];
const incomes = [tx('t5', salary, '1000.00', '2026-01-05')];

let fail: string | null = null;
let categories = [food, fun, home, salary];
let summary: typeof january | typeof empty = january;

function mockApi() {
  vi.mocked(api).mockImplementation((path) => {
    const reply = (value: unknown) => Promise.resolve(value) as Promise<never>;
    if (path === '/auth/me') return reply(user);
    if (fail && path.startsWith(fail))
      return Promise.reject(new ApiError(500, 'boom'));
    if (path === '/categories') return reply(categories);
    if (path === '/categories/options')
      return reply({ icons: ['tag'], colors: ['#5a6b7a'] });
    const query = new URLSearchParams(path.split('?')[1]);
    if (path.startsWith('/transactions/summary'))
      return reply(query.get('month') === '1' ? summary : empty);
    if (query.get('dateFrom') !== '2026-01-01') return reply({ data: [] });
    return reply({
      data: query.get('type') === 'EXPENSE' ? expenses : incomes,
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

const click = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole('button', { name }));
const loaded = () => screen.findByText('€959.70');
const rows = (section: string) =>
  within(screen.getByRole('region', { name: section }))
    .getAllByRole('button')
    .map((button) => button.textContent);

describe('Dashboard', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 0, 5, 12));
    fail = null;
    categories = [food, fun, home, salary];
    summary = january;
    mockApi();
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('lists expense and income groups with their totals', async () => {
    renderDashboard();
    await loaded();
    expect(rows('Expenses')).toEqual(['Home−€40', 'Food−€0.30']);
    expect(rows('Income')).toEqual(['Salary+€1,000']);
  });

  it('expands groups independently, note or name, newest first', async () => {
    renderDashboard();
    await loaded();
    const section = screen.getByRole('region', { name: 'Expenses' });
    const row = (name: string) =>
      within(section).getByRole('button', { name: new RegExp(name) });
    fireEvent.click(row('Food'));
    fireEvent.click(row('Home'));
    expect(row('Food').getAttribute('aria-expanded')).toBe('true');
    expect(
      within(section)
        .getAllByRole('listitem')
        .map((item) => item.textContent)
        .filter((text) => /bread|Jan/.test(text ?? '')),
    ).toEqual(expect.arrayContaining(['breadJan 4−€0.10', 'FoodJan 2−€0.20']));
    expect(screen.getByText('rent')).toBeTruthy();
  });

  it('hides a section without transactions', async () => {
    summary = {
      ...january,
      income: empty.income as typeof january.income,
    };
    renderDashboard();
    await loaded();
    expect(screen.queryByRole('region', { name: 'Income' })).toBeNull();
  });

  it('says that a month without transactions is empty', async () => {
    renderDashboard();
    await loaded();
    click('Previous month');
    expect(await screen.findByText('No transactions this month')).toBeTruthy();
    // Balance, and income and expense in the centre of the ring.
    expect(screen.getAllByText('€0')).toHaveLength(3);
    expect(screen.queryByRole('region', { name: 'Expenses' })).toBeNull();
  });

  it.each(['/transactions/summary', '/categories'])(
    'reports a failed load of %s, and retries',
    async (path) => {
      fail = path;
      renderDashboard();
      expect((await screen.findByRole('alert')).textContent).toContain(
        'Could not load the month.',
      );
      expect(screen.queryByText('Balance')).toBeNull();
      fail = null;
      click('Retry');
      expect(await loaded()).toBeTruthy();
    },
  );

  it('names every expense group with its share', async () => {
    renderDashboard();
    await loaded();
    expect(screen.getByRole('button', { name: 'Home: €40, 99%' })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Food: €0.30, <1%' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Fun: no expenses' }),
    ).toBeTruthy();
  });

  it('opens a group by days and returns', async () => {
    renderDashboard();
    await loaded();
    click(/^Food: /);
    const panel = screen.getByRole('region', { name: 'Food' });
    expect(within(panel).getByText('−€0.30')).toBeTruthy();
    expect(
      within(panel)
        .getAllByRole('heading', { level: 3 })
        .map((h) => h.textContent),
    ).toEqual(['Sunday, January 4', 'Friday, January 2']);
    expect(screen.queryByRole('region', { name: 'Expenses' })).toBeNull();
    click('All categories');
    expect(screen.getByRole('region', { name: 'Expenses' })).toBeTruthy();
    click(/^Food: /);
    click(/^Food: /);
    expect(screen.queryByRole('region', { name: 'Food' })).toBeNull();
  });

  it('keeps the group open in another month', async () => {
    renderDashboard();
    await loaded();
    click(/^Food: /);
    click('Previous month');
    expect(
      await screen.findByText('No transactions in this category this month.'),
    ).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Food' })).toBeTruthy();
  });

  it('adds an expense into the open group', async () => {
    renderDashboard();
    await loaded();
    click(/^Home: /);
    click('Add an expense to this category');
    const dialog = screen.getByRole('dialog');
    expect(
      within(dialog)
        .getByRole('button', { name: 'Home' })
        .getAttribute('aria-pressed'),
    ).toBe('true');
  });

  it('opens the dialog of the pressed dock button', async () => {
    renderDashboard();
    await loaded();
    click(/^Home: /);
    click('Add expense');
    expect(
      within(screen.getByRole('dialog'))
        .getByRole('button', { name: 'Home' })
        .getAttribute('aria-pressed'),
    ).toBe('true');
  });

  it('opens a new income from the dock', async () => {
    renderDashboard();
    await loaded();
    click('Add income');
    expect(screen.getByRole('heading', { name: 'New income' })).toBeTruthy();
  });

  it('opens the category form for the open group', async () => {
    renderDashboard();
    await loaded();
    click(/^Food: /);
    click('Edit category');
    await waitFor(() => expect(screen.getByDisplayValue('Food')).toBeTruthy());
  });

  const centre = () => screen.getByTestId('ring-centre').textContent;
  const slices = (container: HTMLElement) =>
    container.querySelectorAll('[data-slice]');

  it('draws a slice per spending group and the month in the centre', async () => {
    const { container } = renderDashboard();
    await loaded();
    expect(slices(container)).toHaveLength(2);
    expect(centre()).toBe('+€1,000−€40.30');
  });

  it('opens a group from its slice and names it in the centre', async () => {
    const { container } = renderDashboard();
    await loaded();
    fireEvent.click(container.querySelector('[data-slice="c3"]')!);
    expect(screen.getByRole('region', { name: 'Home' })).toBeTruthy();
    expect(centre()).toBe('Home99%');
  });

  it('keeps only the track in a month without expenses', async () => {
    const { container } = renderDashboard();
    await loaded();
    click('Previous month');
    await screen.findByText('No transactions this month');
    expect(slices(container)).toHaveLength(0);
    expect(centre()).toBe('€0€0');
  });

  it('has no list of all groups with eight or fewer', async () => {
    renderDashboard();
    await loaded();
    expect(
      screen.queryByRole('button', { name: 'Show all categories' }),
    ).toBeNull();
  });

  it('switches to all groups and back to the ring', async () => {
    categories = [
      food,
      home,
      salary,
      ...Array.from({ length: 7 }, (_, i) => category(`x${i}`, `Extra ${i}`)),
    ];
    renderDashboard();
    await loaded();
    const hidden = () =>
      screen.queryByRole('button', { name: 'Extra 6: no expenses' });
    expect(hidden()).toBeNull();
    click('Show all categories');
    expect(screen.queryByTestId('ring-centre')).toBeNull();
    click('Back to the ring');
    expect(screen.getByTestId('ring-centre')).toBeTruthy();
    click('Show all categories');
    fireEvent.click(hidden()!);
    expect(screen.getByTestId('ring-centre')).toBeTruthy();
    expect(hidden()!.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('region', { name: 'Extra 6' })).toBeTruthy();
  });
});
