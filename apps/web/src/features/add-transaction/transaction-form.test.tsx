import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Category, CategoryType } from '@/entities/category';
import { api } from '@/shared/api';
import messages from '../../../messages/en.json';
import { TransactionForm } from './transaction-form';

vi.mock('@/shared/api', () => ({ api: vi.fn() }));

const user = { id: 'u1', email: 'a@b.c', name: null, currency: 'EUR' };

const category = (id: string, name: string, type: CategoryType): Category => ({
  id,
  name,
  type,
  icon: 'other',
  color: null,
});

const categories = [
  category('1', 'Food', 'EXPENSE'),
  category('2', 'Salary', 'INCOME'),
  category('3', 'Transport', 'EXPENSE'),
  category('4', 'Gifts', 'INCOME'),
];

const pending = () => new Promise<never>(() => {});

function mockApi(
  responses: Partial<Record<string, () => Promise<unknown>>> = {},
) {
  const all: typeof responses = {
    '/auth/me': async () => user,
    '/categories': async () => categories,
    ...responses,
  };
  vi.mocked(api).mockImplementation((path) => all[path]!() as Promise<never>);
}

function renderForm(initialType: CategoryType = 'EXPENSE') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="en" messages={messages}>
        <TransactionForm initialType={initialType} />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const pressed = (name: string | RegExp) =>
  button(name).getAttribute('aria-pressed');
const groups = () =>
  within(screen.getByRole('group', { name: 'Category' }))
    .queryAllByRole('button')
    .map((b) => b.textContent);

describe('TransactionForm', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    // Single-digit month and day, late evening local time.
    vi.setSystemTime(new Date(2026, 0, 5, 23, 30));
    mockApi();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.mocked(api).mockReset();
  });

  it('renders nothing until the profile is loaded', async () => {
    mockApi({ '/auth/me': pending });
    const { container } = renderForm();
    await vi.waitFor(() => expect(api).toHaveBeenCalledWith('/categories'));
    expect(container.innerHTML).toBe('');
  });

  it('offers only expense groups for an expense, the first one selected', async () => {
    renderForm('EXPENSE');
    await screen.findByRole('button', { name: /Food/ });
    expect(groups()).toEqual(['✔ Food', 'Transport']);
    expect(pressed('Expense')).toBe('true');
    expect(pressed('Income')).toBe('false');
    expect(pressed(/Food/)).toBe('true');
    expect(pressed('Transport')).toBe('false');
  });

  it('starts on income when asked to', async () => {
    renderForm('INCOME');
    await screen.findByRole('button', { name: /Salary/ });
    expect(groups()).toEqual(['✔ Salary', 'Gifts']);
    expect(pressed('Income')).toBe('true');
  });

  it('selects the clicked group', async () => {
    renderForm();
    fireEvent.click(await screen.findByRole('button', { name: 'Transport' }));
    expect(groups()).toEqual(['Food', '✔ Transport']);
    expect(pressed(/Transport/)).toBe('true');
    expect(pressed('Food')).toBe('false');
  });

  it('selects a group of the new type after the type changes', async () => {
    renderForm();
    fireEvent.click(await screen.findByRole('button', { name: 'Transport' }));
    fireEvent.click(button('Income'));
    expect(pressed('Income')).toBe('true');
    expect(groups()).toEqual(['✔ Salary', 'Gifts']);
  });

  it('shows loading while groups are on the way', async () => {
    mockApi({ '/categories': pending });
    renderForm();
    expect(await screen.findByText('Loading…')).toBeTruthy();
    expect(groups()).toEqual([]);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('reports that groups could not be loaded', async () => {
    mockApi({ '/categories': () => Promise.reject(new Error('boom')) });
    renderForm();
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Could not load categories',
    );
    expect(screen.queryByText('Loading…')).toBeNull();
  });

  it('shows the user currency and today in local time', async () => {
    renderForm();
    expect(await screen.findByText('EUR')).toBeTruthy();
    expect(screen.getByLabelText<HTMLInputElement>('Date').value).toBe(
      '2026-01-05',
    );
  });

  it('links to the group list and back home', async () => {
    renderForm();
    const link = await screen.findByRole('link', { name: '+ New' });
    expect(link.getAttribute('href')).toBe('/categories');
    expect(
      screen.getByRole('link', { name: 'Cancel' }).getAttribute('href'),
    ).toBe('/');
  });

  it('cannot save yet', async () => {
    renderForm();
    const save = await screen.findByRole<HTMLButtonElement>('button', {
      name: 'Save',
    });
    expect(save.disabled).toBe(true);
    // Submitting by other means must not reload the page.
    expect(fireEvent.submit(save.closest('form')!)).toBe(false);
  });
});
