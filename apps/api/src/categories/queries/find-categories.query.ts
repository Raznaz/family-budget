import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import type { TransactionType } from '../../generated/prisma/client';
import { CategoriesService } from '../categories.service';

export type CategoryRef = { id: string; name: string; type: TransactionType };

// The user's own categories among `ids`; unknown and foreign ids are absent.
export class FindCategoriesQuery extends Query<CategoryRef[]> {
  constructor(
    public readonly userId: string,
    public readonly ids: string[],
  ) {
    super();
  }
}

@QueryHandler(FindCategoriesQuery)
export class FindCategoriesHandler implements IQueryHandler<FindCategoriesQuery> {
  constructor(private readonly categories: CategoriesService) {}

  execute({ userId, ids }: FindCategoriesQuery) {
    return this.categories.findByIds(userId, ids);
  }
}
