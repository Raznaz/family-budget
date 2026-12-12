import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import type { User } from '../../generated/prisma/client';
import { UsersService } from '../users.service';

export class FindUserByIdQuery extends Query<User | null> {
  constructor(public readonly id: string) {
    super();
  }
}

@QueryHandler(FindUserByIdQuery)
export class FindUserByIdHandler implements IQueryHandler<FindUserByIdQuery> {
  constructor(private readonly users: UsersService) {}

  execute({ id }: FindUserByIdQuery) {
    return this.users.findById(id);
  }
}
