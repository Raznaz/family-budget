import type { User } from '../generated/prisma/client';

export type PublicUser = Pick<User, 'id' | 'email' | 'name' | 'currency'>;

/**
 * The only place a User becomes API output, so `passwordHash` cannot leak.
 *
 * @param user - User row from the database.
 * @returns `id`, `email`, `name` and `currency`. Throws nothing.
 */
export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    currency: user.currency,
  };
}
