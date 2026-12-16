import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { Prisma, TransactionType } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { FindCategoriesQuery } from '../categories/queries/find-categories.query';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { ListTransactionsQuery } from './dto/list-transactions.query';
import { UpdateTransactionDto } from './dto/update-transaction.dto';

const select = {
  id: true,
  amount: true,
  type: true,
  date: true,
  note: true,
  categoryId: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.TransactionSelect;

// Read models embed the category; the user is already known to the caller.
const { userId: _userId, ...selectWithoutUser } = select;
const selectWithCategory = {
  ...selectWithoutUser,
  category: {
    select: { id: true, name: true, type: true, icon: true, color: true },
  },
} satisfies Prisma.TransactionSelect;

type Row = { amount: Prisma.Decimal; date: Date };

// Decimal as "1000.00", @db.Date as "YYYY-MM-DD".
const serialize = <T extends Row>(row: T) => ({
  ...row,
  amount: row.amount.toFixed(2),
  date: row.date.toISOString().slice(0, 10),
});

const toDate = (day: string) => new Date(`${day}T00:00:00.000Z`);

@Injectable()
export class TransactionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queryBus: QueryBus,
  ) {}

  async list(userId: string, q: ListTransactionsQuery) {
    if (q.dateFrom && q.dateTo && q.dateFrom > q.dateTo) {
      throw new BadRequestException('dateFrom must not be after dateTo');
    }
    const rows = await this.prisma.transaction.findMany({
      where: {
        userId,
        type: q.type,
        categoryId: q.categoryId,
        date: {
          gte: q.dateFrom ? toDate(q.dateFrom) : undefined,
          lte: q.dateTo ? toDate(q.dateTo) : undefined,
        },
      },
      select: selectWithCategory,
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });
    return { data: rows.map(serialize) };
  }

  async get(userId: string, id: string) {
    const row = await this.prisma.transaction.findFirst({
      where: { id, userId },
      select: selectWithCategory,
    });
    if (!row) throw new NotFoundException('Transaction not found');
    return serialize(row);
  }

  async create(userId: string, dto: CreateTransactionDto) {
    assertNotFuture(dto.date);
    const category = await this.findCategory(userId, dto.categoryId);
    const row = await this.prisma.transaction.create({
      data: {
        amount: dto.amount,
        date: toDate(dto.date),
        note: dto.note,
        categoryId: category.id,
        type: category.type,
        userId,
      },
      select,
    });
    return serialize(row);
  }

  async update(userId: string, id: string, dto: UpdateTransactionDto) {
    if (dto.date) assertNotFuture(dto.date);
    const current = await this.prisma.transaction.findFirst({
      where: { id, userId },
      select: { type: true },
    });
    if (!current) throw new NotFoundException('Transaction not found');
    if (dto.categoryId) {
      const category = await this.findCategory(userId, dto.categoryId);
      if (category.type !== current.type) {
        throw new ConflictException(
          'Category type does not match the transaction type',
        );
      }
    }
    const row = await this.prisma.transaction.update({
      where: { id, userId },
      data: {
        amount: dto.amount,
        categoryId: dto.categoryId,
        date: dto.date ? toDate(dto.date) : undefined,
        note: dto.note,
      },
      select,
    });
    return serialize(row);
  }

  // Not the owner's or unknown id is P2025, mapped to 404 by the global filter.
  async remove(userId: string, id: string) {
    await this.prisma.transaction.delete({ where: { id, userId } });
  }

  async summary(userId: string, year: number, month: number) {
    const groups = await this.prisma.transaction.groupBy({
      by: ['type', 'categoryId'],
      where: {
        userId,
        date: {
          gte: new Date(Date.UTC(year, month - 1, 1)),
          lt: new Date(Date.UTC(year, month, 1)),
        },
      },
      _sum: { amount: true },
    });
    const categories = await this.queryBus.execute(
      new FindCategoriesQuery(userId, [
        ...new Set(groups.map((g) => g.categoryId)),
      ]),
    );
    const names = new Map(categories.map((c) => [c.id, c.name]));

    const part = (type: TransactionType) => {
      const items = groups
        .filter((g) => g.type === type)
        .map((g) => ({
          categoryId: g.categoryId,
          categoryName: names.get(g.categoryId) ?? '',
          amount: g._sum.amount ?? new Prisma.Decimal(0),
        }))
        .sort((a, b) => b.amount.comparedTo(a.amount));
      const total = items.reduce(
        (sum, i) => sum.plus(i.amount),
        new Prisma.Decimal(0),
      );
      return {
        total,
        byCategory: items.map((i) => ({ ...i, amount: i.amount.toFixed(2) })),
      };
    };

    const income = part(TransactionType.INCOME);
    const expense = part(TransactionType.EXPENSE);
    return {
      month,
      year,
      income: { ...income, total: income.total.toFixed(2) },
      expense: { ...expense, total: expense.total.toFixed(2) },
      balance: income.total.minus(expense.total).toFixed(2),
    };
  }

  // Foreign and unknown categories look the same: 404.
  private async findCategory(userId: string, categoryId: string) {
    const [category] = await this.queryBus.execute(
      new FindCategoriesQuery(userId, [categoryId]),
    );
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }
}

function assertNotFuture(day: string) {
  if (day > new Date().toISOString().slice(0, 10)) {
    throw new BadRequestException('date must not be in the future');
  }
}
