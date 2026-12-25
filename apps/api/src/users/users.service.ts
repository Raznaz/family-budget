import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  // A duplicate email surfaces as Prisma P2002 and is mapped to 409 globally.
  create(data: { email: string; passwordHash: string; name?: string }) {
    return this.prisma.user.create({ data });
  }

  findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  /**
   * Finds a user by id.
   *
   * @param id - User id.
   * @returns The `User` row (includes `passwordHash`) or `null`.
   * @throws {Error} Only on a database failure.
   */
  findById(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  updateCurrency(id: string, currency: string) {
    return this.prisma.user.update({ where: { id }, data: { currency } });
  }
}
