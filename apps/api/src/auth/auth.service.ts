import {
  Injectable,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { randomUUID } from 'node:crypto';
import type { User } from '../generated/prisma/client';
import { toPublicUser } from '../users/public-user';
import { CreateUserCommand } from '../users/commands/create-user.command';
import { FindUserByEmailQuery } from '../users/queries/find-user-by-email.query';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService implements OnModuleInit {
  // Verified against when the email is unknown, so response time does not
  // reveal whether an account exists.
  private dummyHash: string;

  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    private readonly jwt: JwtService,
  ) {}

  async onModuleInit() {
    this.dummyHash = await argon2.hash(randomUUID());
  }

  async register(dto: RegisterDto) {
    const user = await this.commandBus.execute(
      new CreateUserCommand(
        dto.email,
        await argon2.hash(dto.password),
        dto.name,
      ),
    );
    return this.openSession(user);
  }

  async login(dto: LoginDto) {
    const user = await this.queryBus.execute(
      new FindUserByEmailQuery(dto.email),
    );
    const valid = await argon2.verify(
      user?.passwordHash ?? this.dummyHash,
      dto.password,
    );
    if (!user || !valid) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.openSession(user);
  }

  private openSession(user: User) {
    const token = this.jwt.sign({ sub: user.id });
    // Cookie lifetime follows the token's own expiry, one source of truth.
    const { exp } = this.jwt.decode<{ exp: number }>(token);
    return {
      user: toPublicUser(user),
      token,
      maxAgeMs: Math.max(0, exp * 1000 - Date.now()),
    };
  }
}
