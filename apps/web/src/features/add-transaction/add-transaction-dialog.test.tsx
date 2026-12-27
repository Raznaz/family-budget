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
import type { Category, CategoryType } from '@/entities/category';
import { api, ApiError } from '@/shared/api';
import messages from '../../../messages/en.json';
import { AddTransactionDialog } from './add-transaction-dialog';

vi.mock('@/shared/api', async (original) => ({
  ...(await original<typeof import('@/shared/api')>()),
  api: vi.fn(),
}));

const user = { id: 'u1', email: 'a@b.c', name: null, currency: 'EUR' };

const category = (id: string, name: string, type: CategoryType): Category => ({
  id,
  name,
  type,
  icon: 'tag',
  color: null,
});

const categories = [
  category('1', 'Food', 'EXPENSE'),
  category('2', 'Salary', 'INCOME'),
  category('3', 'Transport', 'EXPENSE'),
];

const save = vi.fn();
let list = categories;

const onClose = vi.fn();
const onSaved = vi.fn();

function renderDialog(type: CategoryType = 'EXPENSE') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="en" messages={messages}>
        <AddTransactionDialog type={type} onClose={onClose} onSaved={onSaved} />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

const field = (name: RegExp) => screen.getByLabelText<HTMLInputElement>(name);
const type = (name: RegExp, value: string) =>
  fireEvent.change(field(name), { target: { value } });
const submit = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
const groups = () =>
  within(screen.getByRole('group', { name: 'Category' }))
    .queryAllByRole('button')
    .map((b) => `${b.textContent}:${b.getAttribute('aria-pressed')}`);
const ready = () => screen.findByRole('button', { name: /Food/ });

describe('AddTransactionDialog', () => {
  beforeEach(() => {
    // jsdom has <dialog> but not its methods.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
      this.dispatchEvent(new Event('close'));
    };
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 0, 5, 23, 30));
    list = categories;
    save.mockReset().mockResolvedValue({ id: 't1' });
    vi.mocked(api).mockImplementation((path, options) => {
      if (path === '/auth/me') return Promise.resolve(user) as Promise<never>;
      if (path === '/categories')
        return Promise.resolve(list) as Promise<never>;
      return save(path, options);
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('offers the groups of the asked type, first one selected, dated today', async () => {
    renderDialog();
    await ready();
    expect(screen.getByRole('heading', { name: 'New expense' })).toBeTruthy();
    expect(groups()).toEqual(['Food:true', 'Transport:false']);
    expect(field(/^Date/).value).toBe('2026-01-05');
    expect(field(/^Amount, €/)).toBeTruthy();
  });

  it('saves a comma amount with the chosen group and closes', async () => {
    renderDialog();
    await ready();
    type(/^Amount/, ' 1 150,50 ');
    type(/^Comment/, ' taxi ');
    fireEvent.click(screen.getByRole('button', { name: 'Transport' }));
    submit();
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(save).toHaveBeenCalledWith('/transactions', {
      method: 'POST',
      body: {
        amount: '1150.50',
        categoryId: '3',
        date: '2026-01-05',
        note: 'taxi',
      },
    });
    expect(onSaved).toHaveBeenCalledWith('2026-01-05');
  });

  it.each(['', 'abc', '0', '-1', '1.234', '1000000000'])(
    'rejects the amount "%s" without a request',
    async (amount) => {
      renderDialog();
      await ready();
      type(/^Amount/, amount);
      submit();
      expect((await screen.findByRole('alert')).textContent).toBe(
        'Enter an amount above zero, with at most two decimals',
      );
      expect(save).not.toHaveBeenCalled();
    },
  );

  it.each(['', '2026-01-06'])('rejects the date "%s"', async (date) => {
    renderDialog();
    await ready();
    type(/^Amount/, '10');
    type(/^Date/, date);
    submit();
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Choose a date no later than today',
    );
    expect(save).not.toHaveBeenCalled();
  });

  it('keeps the values and explains a server error', async () => {
    save.mockRejectedValue(new ApiError(500, 'boom'));
    renderDialog();
    await ready();
    type(/^Amount/, '10');
    submit();
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Could not save, please try again',
    );
    expect(field(/^Amount/).value).toBe('10');
    expect(onClose).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('does not send a second request while saving', async () => {
    save.mockReturnValue(new Promise(() => {}));
    renderDialog();
    await ready();
    type(/^Amount/, '10');
    submit();
    const button = screen.getByRole<HTMLButtonElement>('button', {
      name: 'Save',
    });
    await waitFor(() => expect(button.disabled).toBe(true));
    submit();
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('closes without saving', async () => {
    renderDialog();
    await ready();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it('points to the group list when there is no group of the type', async () => {
    list = [];
    renderDialog('INCOME');
    const link = await screen.findByRole('link', { name: 'Add a category' });
    expect(link.getAttribute('href')).toBe('/categories');
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: 'Save' }).disabled,
    ).toBe(true);
  });
});
