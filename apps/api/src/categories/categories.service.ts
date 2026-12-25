import { ConflictException, Injectable } from '@nestjs/common';
import { Prisma, TransactionType } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { DEFAULT_CATEGORIES } from './categories.constants';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

const select = {
  id: true,
  name: true,
  type: true,
  icon: true,
  color: true,
} satisfies Prisma.CategorySelect;

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string, type?: TransactionType) {
    const rows = await this.prisma.category.findMany({
      where: { userId, type },
      select,
    });
    // Sorted here, not in SQL: the database collation may not know Russian.
    return rows.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  }

  /**
   * Finds the user's categories among the given ids.
   *
   * @param userId - Owner of the categories.
   * @param ids - Category ids.
   * @returns `id`, `name` and `type` of each match; unknown and foreign ids are absent.
   * @throws {Error} Only on a database failure.
   */
  findByIds(userId: string, ids: string[]) {
    return this.prisma.category.findMany({
      where: { userId, id: { in: ids } },
      select: { id: true, name: true, type: true },
    });
  }

  // A duplicate (user, name, type) is P2002, mapped to 409 by the global filter.
  create(userId: string, dto: CreateCategoryDto) {
    return this.prisma.category.create({ data: { ...dto, userId }, select });
  }

  // Not the owner's or unknown id is P2025, mapped to 404 by the global filter.
  update(userId: string, id: string, dto: UpdateCategoryDto) {
    return this.prisma.category.update({
      where: { id, userId },
      data: dto,
      select,
    });
  }

  async remove(userId: string, id: string) {
    try {
      await this.prisma.category.delete({ where: { id, userId } });
    } catch (e) {
      // The one place that needs more than the generic P2003 message.
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2003'
      ) {
        throw new ConflictException(
          'Category has transactions: move or delete them first',
        );
      }
      throw e;
    }
  }

  // Idempotent: the unique (user, name, type) index skips what already exists.
  async seedDefaults(userId: string) {
    await this.prisma.category.createMany({
      data: DEFAULT_CATEGORIES.map((c) => ({ ...c, userId })),
      skipDuplicates: true,
    });
  }
}
