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

/**
 * Converts a database row to its API shape.
 *
 * @param row - Row with a Decimal `amount` and a `date`.
 * @returns Copy of the row with `amount` as "1000.00" and `date` as "YYYY-MM-DD".
 */
const serialize = <T extends Row>(row: T) => ({
  ...row,
  amount: row.amount.toFixed(2),
  date: row.date.toISOString().slice(0, 10),
});

/**
 * Converts a calendar day to a Date at UTC midnight.
 *
 * @param day - Day as "YYYY-MM-DD", already validated.
 * @returns The Date; an Invalid Date for a malformed string (no exception).
 */
const toDate = (day: string) => new Date(`${day}T00:00:00.000Z`);

/**
 * Business rules of transactions. Every method is scoped by the owner's id.
 * Database errors are not caught here: `PrismaExceptionFilter` maps them to HTTP.
 */
@Injectable()
export class TransactionsService {
  /**
   * @param prisma - Database client; this module owns the `transaction` table.
   * @param queryBus - Used to read categories, which another module owns.
   */
  constructor(
    private readonly prisma: PrismaService,
    private readonly queryBus: QueryBus,
  ) {}

  /**
   * Lists the user's transactions of one type, newest first.
   *
   * @param userId - Owner of the transactions.
   * @param q - `type`, plus optional `dateFrom`, `dateTo` (both inclusive) and `categoryId`.
   * @returns `{ data }`: serialized transactions with their category; empty if nothing matches.
   * @throws {BadRequestException} 400: `dateFrom` is after `dateTo`.
   */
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

  /**
   * Returns one transaction with its category.
   *
   * @param userId - Owner of the transaction.
   * @param id - Transaction id.
   * @returns The serialized transaction with its category.
   * @throws {NotFoundException} 404: unknown id or another user's transaction.
   */
  async get(userId: string, id: string) {
    const row = await this.prisma.transaction.findFirst({
      where: { id, userId },
      select: selectWithCategory,
    });
    if (!row) throw new NotFoundException('Transaction not found');
    return serialize(row);
  }

  /**
   * Creates a transaction. Its `type` is copied from the category, never taken from the client.
   *
   * @param userId - Owner of the new transaction.
   * @param dto - Amount, category, date and optional note.
   * @returns The serialized transaction without the embedded category.
   * @throws {BadRequestException} 400: `date` is in the future (see `assertNotFuture`).
   * @throws {NotFoundException} 404: unknown or another user's category.
   * @throws {Prisma.PrismaClientKnownRequestError} P2003 (409): the category was deleted after the check.
   */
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

  /**
   * Partially updates a transaction; omitted fields keep their values.
   *
   * @param userId - Owner of the transaction.
   * @param id - Transaction id.
   * @param dto - Fields to change. A new category must have the same type.
   * @returns The serialized updated transaction without the embedded category.
   * @throws {BadRequestException} 400: `date` is in the future (see `assertNotFuture`).
   * @throws {NotFoundException} 404: unknown or foreign transaction or category.
   * @throws {ConflictException} 409: the category type differs from the transaction type.
   * @throws {Prisma.PrismaClientKnownRequestError} P2025 (404) or P2003 (409): the
   * transaction or the category was deleted after the check.
   */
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

  /**
   * Deletes a transaction.
   *
   * @param userId - Owner of the transaction.
   * @param id - Transaction id.
   * @returns Nothing.
   * @throws {Prisma.PrismaClientKnownRequestError} P2025 (404): unknown id or another
   * user's transaction.
   */
  async remove(userId: string, id: string) {
    await this.prisma.transaction.delete({ where: { id, userId } });
  }

  /**
   * Sums one calendar month by type and category.
   *
   * @param userId - Owner of the transactions.
   * @param year - Calendar year.
   * @param month - Month, 1-12.
   * @returns `{ month, year, income, expense, balance }`. `income` and `expense` hold
   * `total` and `byCategory` (largest first); `balance` is income minus expense.
   * Amounts are strings with two decimals. An empty month gives zeros.
   */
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

    /**
     * Builds the totals of one transaction type from the grouped rows.
     *
     * @param type - INCOME or EXPENSE.
     * @returns `total` as a Decimal and `byCategory` sorted by amount, descending.
     */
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

  /**
   * Reads one of the user's categories through the QueryBus.
   *
   * @param userId - Owner of the category.
   * @param categoryId - Category id.
   * @returns The category's `id`, `name` and `type`.
   * @throws {NotFoundException} 404: unknown or another user's category.
   */
  private async findCategory(userId: string, categoryId: string) {
    const [category] = await this.queryBus.execute(
      new FindCategoriesQuery(userId, [categoryId]),
    );
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }
}

/**
 * Rejects a day later than today in UTC+14, the easternmost time zone. "Today" of
 * any client passes, whatever its zone; the web form limits the choice to the
 * client's own today.
 *
 * @param day - Day as "YYYY-MM-DD".
 * @returns Nothing.
 * @throws {BadRequestException} 400: the day is in the future.
 */
function assertNotFuture(day: string) {
  const latest = new Date(Date.now() + 14 * 60 * 60 * 1000);
  if (day > latest.toISOString().slice(0, 10)) {
    throw new BadRequestException('date must not be in the future');
  }
}
