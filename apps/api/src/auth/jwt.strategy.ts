import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { QueryBus } from '@nestjs/cqrs';
import { PassportStrategy } from '@nestjs/passport';
import type { Request } from 'express';
import { Strategy } from 'passport-jwt';
import { toPublicUser } from '../users/public-user';
import { FindUserByIdQuery } from '../users/queries/find-user-by-id.query';
import { ACCESS_TOKEN_COOKIE } from './auth.constants';

/** Verifies the HS256 JWT from the `access_token` cookie. */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  /**
   * @param config - Source of `JWT_SECRET`.
   * @param queryBus - Used to load the user.
   * @throws {TypeError} At startup: `JWT_SECRET` is not set.
   */
  constructor(
    config: ConfigService,
    private readonly queryBus: QueryBus,
  ) {
    super({
      jwtFromRequest: (req: Request) =>
        (req?.cookies?.[ACCESS_TOKEN_COOKIE] as string | undefined) ?? null,
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
      algorithms: ['HS256'],
      ignoreExpiration: false,
    });
  }

  /**
   * Turns a verified token into `request.user`.
   *
   * @param payload - Token payload; `sub` is the user id.
   * @returns The `PublicUser`.
   * @throws {UnauthorizedException} 401: the user no longer exists.
   */
  async validate(payload: { sub: string }) {
    const user = await this.queryBus.execute(
      new FindUserByIdQuery(payload.sub),
    );
    if (!user) throw new UnauthorizedException();
    return toPublicUser(user);
  }
}
