import type { User } from '../generated/prisma/client';

export type PublicUser = Pick<User, 'id' | 'email' | 'name' | 'currency'>;

// The only place a User becomes API output, so passwordHash cannot leak.
export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    currency: user.currency,
  };
}
