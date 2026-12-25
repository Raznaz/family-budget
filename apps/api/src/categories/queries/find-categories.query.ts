import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import type { TransactionType } from '../../generated/prisma/client';
import { CategoriesService } from '../categories.service';

export type CategoryRef = { id: string; name: string; type: TransactionType };

/** The user's own categories among `ids`; unknown and foreign ids are absent from the result. */
export class FindCategoriesQuery extends Query<CategoryRef[]> {
  /**
   * @param userId - Owner of the categories.
   * @param ids - Category ids to look up.
   */
  constructor(
    public readonly userId: string,
    public readonly ids: string[],
  ) {
    super();
  }
}

/** Handler of `FindCategoriesQuery`. */
@QueryHandler(FindCategoriesQuery)
export class FindCategoriesHandler implements IQueryHandler<FindCategoriesQuery> {
  /** @param categories - Service of the categories module. */
  constructor(private readonly categories: CategoriesService) {}

  /**
   * Runs the query.
   *
   * @param query - Owner and ids.
   * @returns The found categories as `CategoryRef[]`, possibly empty.
   * @throws {Error} Only on a database failure; a missing id is not an error.
   */
  execute({ userId, ids }: FindCategoriesQuery) {
    return this.categories.findByIds(userId, ids);
  }
}
