import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import type { QueryBus } from '@nestjs/cqrs';
import { Prisma } from '../generated/prisma/client';
import type { PrismaService } from '../prisma/prisma.service';
import { TransactionsService } from './transactions.service';

describe('TransactionsService', () => {
  const prisma = {
    transaction: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      groupBy: jest.fn(),
    },
  };
  const queryBus = { execute: jest.fn() };
  const service = new TransactionsService(
    prisma as unknown as PrismaService,
    queryBus as unknown as QueryBus,
  );

  const row = {
    amount: new Prisma.Decimal('10'),
    date: new Date('2026-01-15T00:00:00.000Z'),
  };
  const dto = { amount: '10.00', categoryId: 'c1', date: '2026-01-15' };
  const group = (type: string, categoryId: string, amount: string) => ({
    type,
    categoryId,
    _sum: { amount: new Prisma.Decimal(amount) },
  });

  beforeEach(() => jest.resetAllMocks());
  afterEach(() => jest.useRealTimers());

  it('rejects a future date before touching the database', async () => {
    await expect(
      service.create('u1', {
        amount: '10.00',
        categoryId: 'c1',
        date: '2999-01-01',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(queryBus.execute).not.toHaveBeenCalled();
  });

  it('copies the type from the category on create', async () => {
    queryBus.execute.mockResolvedValue([
      { id: 'c1', name: 'Оклад', type: 'INCOME' },
    ]);
    prisma.transaction.create.mockResolvedValue({
      amount: { toFixed: () => '10.00' },
      date: new Date('2026-01-15'),
    });
    await service.create('u1', {
      amount: '10.00',
      categoryId: 'c1',
      date: '2026-01-15',
    });
    expect(prisma.transaction.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ type: 'INCOME', userId: 'u1' }),
      }),
    );
  });

  it('refuses to move a transaction to a category of another type', async () => {
    prisma.transaction.findFirst.mockResolvedValue({ type: 'EXPENSE' });
    queryBus.execute.mockResolvedValue([
      { id: 'c2', name: 'Оклад', type: 'INCOME' },
    ]);
    await expect(
      service.update('u1', 't1', { categoryId: 'c2' }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.transaction.update).not.toHaveBeenCalled();
  });

  it.each([
    // 23:00 UTC: it is already 2 March east of UTC.
    ['2026-03-01T23:00:00.000Z', '2026-03-02', '2026-03-03'],
    // 05:00 UTC: still 1 March even at UTC+14.
    ['2026-03-01T05:00:00.000Z', '2026-03-01', '2026-03-02'],
  ])(
    'at %s accepts %s and rejects %s, by the date in UTC+14',
    async (now, latest, tooLate) => {
      jest.useFakeTimers({ now: new Date(now) });
      queryBus.execute.mockResolvedValue([{ id: 'c1', type: 'EXPENSE' }]);
      prisma.transaction.create.mockResolvedValue(row);
      await expect(
        service.create('u1', { ...dto, date: latest }),
      ).resolves.toBeDefined();
      await expect(
        service.create('u1', { ...dto, date: tooLate }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.transaction.create).toHaveBeenCalledTimes(1);
    },
  );

  it('does not create with a category the user does not have', async () => {
    queryBus.execute.mockResolvedValue([]);
    await expect(service.create('u1', dto)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(queryBus.execute).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'u1' }),
    );
    expect(prisma.transaction.create).not.toHaveBeenCalled();
  });

  it('serializes amount and date of a found transaction', async () => {
    prisma.transaction.findFirst.mockResolvedValue(row);
    await expect(service.get('u1', 't1')).resolves.toEqual({
      amount: '10.00',
      date: '2026-01-15',
    });
    expect(prisma.transaction.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 't1', userId: 'u1' } }),
    );
  });

  it('answers not found for a missing or foreign transaction', async () => {
    prisma.transaction.findFirst.mockResolvedValue(null);
    await expect(service.get('u1', 't1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(
      service.update('u1', 't1', { note: 'x' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.transaction.update).not.toHaveBeenCalled();
  });

  it('rejects a future date on update before reading anything', async () => {
    await expect(
      service.update('u1', 't1', { date: '2999-01-01' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.transaction.findFirst).not.toHaveBeenCalled();
  });

  it('leaves omitted fields alone and looks up no category', async () => {
    prisma.transaction.findFirst.mockResolvedValue({ type: 'EXPENSE' });
    prisma.transaction.update.mockResolvedValue(row);
    await service.update('u1', 't1', { note: 'x' });
    expect(queryBus.execute).not.toHaveBeenCalled();
    expect(prisma.transaction.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 't1', userId: 'u1' },
        data: {
          amount: undefined,
          categoryId: undefined,
          date: undefined,
          note: 'x',
        },
      }),
    );
  });

  it('rejects a reversed date range but allows a single day', async () => {
    await expect(
      service.list('u1', {
        type: 'EXPENSE',
        dateFrom: '2026-01-16',
        dateTo: '2026-01-15',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.transaction.findMany).not.toHaveBeenCalled();

    prisma.transaction.findMany.mockResolvedValue([row]);
    const res = await service.list('u1', {
      type: 'EXPENSE',
      dateFrom: '2026-01-15',
      dateTo: '2026-01-15',
    });
    expect(res.data).toEqual([{ amount: '10.00', date: '2026-01-15' }]);
  });

  it('deletes only within the owner', async () => {
    await service.remove('u1', 't1');
    expect(prisma.transaction.delete).toHaveBeenCalledWith({
      where: { id: 't1', userId: 'u1' },
    });
  });

  it('sums a month: numeric order, exact cents, negative balance', async () => {
    prisma.transaction.groupBy.mockResolvedValue([
      group('EXPENSE', 'small', '900'),
      group('EXPENSE', 'big', '1000.20'),
      group('INCOME', 'pay', '0.10'),
    ]);
    queryBus.execute.mockResolvedValue([{ id: 'big', name: 'Rent' }]);

    const res = await service.summary('u1', 2026, 12);

    expect(prisma.transaction.groupBy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: 'u1',
          date: {
            gte: new Date('2026-12-01T00:00:00.000Z'),
            lt: new Date('2027-01-01T00:00:00.000Z'),
          },
        },
      }),
    );
    expect(res.expense).toEqual({
      total: '1900.20',
      byCategory: [
        { categoryId: 'big', categoryName: 'Rent', amount: '1000.20' },
        { categoryId: 'small', categoryName: '', amount: '900.00' },
      ],
    });
    expect(res.balance).toBe('-1900.10');
  });
});
