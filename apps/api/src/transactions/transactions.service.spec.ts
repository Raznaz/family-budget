import { BadRequestException, ConflictException } from '@nestjs/common';
import type { QueryBus } from '@nestjs/cqrs';
import type { PrismaService } from '../prisma/prisma.service';
import { TransactionsService } from './transactions.service';

describe('TransactionsService', () => {
  const prisma = {
    transaction: { findFirst: jest.fn(), create: jest.fn(), update: jest.fn() },
  };
  const queryBus = { execute: jest.fn() };
  const service = new TransactionsService(
    prisma as unknown as PrismaService,
    queryBus as unknown as QueryBus,
  );

  beforeEach(() => jest.resetAllMocks());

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
});
