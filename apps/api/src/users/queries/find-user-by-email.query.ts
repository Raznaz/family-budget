import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import type { User } from '../../generated/prisma/client';
import { UsersService } from '../users.service';

export class FindUserByEmailQuery extends Query<User | null> {
  constructor(public readonly email: string) {
    super();
  }
}

@QueryHandler(FindUserByEmailQuery)
export class FindUserByEmailHandler implements IQueryHandler<FindUserByEmailQuery> {
  constructor(private readonly users: UsersService) {}

  execute({ email }: FindUserByEmailQuery) {
    return this.users.findByEmail(email);
  }
}
