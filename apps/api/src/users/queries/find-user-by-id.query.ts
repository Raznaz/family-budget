import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import type { User } from '../../generated/prisma/client';
import { UsersService } from '../users.service';

/** Looks up a user by id; the result is `null` if there is none. */
export class FindUserByIdQuery extends Query<User | null> {
  /** @param id - User id. */
  constructor(public readonly id: string) {
    super();
  }
}

/** Handler of `FindUserByIdQuery`. */
@QueryHandler(FindUserByIdQuery)
export class FindUserByIdHandler implements IQueryHandler<FindUserByIdQuery> {
  /** @param users - Service of the users module. */
  constructor(private readonly users: UsersService) {}

  /**
   * Runs the query.
   *
   * @param query - Holds the user id.
   * @returns The `User` row (includes `passwordHash`) or `null`.
   * @throws {Error} Only on a database failure.
   */
  execute({ id }: FindUserByIdQuery) {
    return this.users.findById(id);
  }
}
