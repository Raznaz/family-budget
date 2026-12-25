import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { PublicUser } from '../users/public-user';

/**
 * Injects the session owner that `JwtStrategy.validate` put on the request.
 *
 * @returns The `PublicUser`; `undefined` on a `@Public()` route. Throws nothing.
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): PublicUser =>
    ctx.switchToHttp().getRequest<Request & { user: PublicUser }>().user,
);
