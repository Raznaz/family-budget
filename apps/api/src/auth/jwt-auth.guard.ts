import { ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { IS_PUBLIC_KEY } from '../common/public.decorator';

/** Registered globally: every route requires a session unless marked `@Public()`. */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  /** @param reflector - Reads the `@Public()` metadata. */
  constructor(private readonly reflector: Reflector) {
    super();
  }

  /**
   * Lets public routes through and checks the JWT cookie on all others.
   *
   * @param context - Current request context.
   * @returns `true` for a public route, otherwise the Passport check result.
   * @throws {UnauthorizedException} 401: no token, invalid or expired token, or deleted user.
   */
  canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    return isPublic ? true : super.canActivate(context);
  }
}
