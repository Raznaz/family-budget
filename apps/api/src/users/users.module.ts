import { Module } from '@nestjs/common';
import { CreateUserHandler } from './commands/create-user.command';
import { FindUserByEmailHandler } from './queries/find-user-by-email.query';
import { FindUserByIdHandler } from './queries/find-user-by-id.query';
import { UsersService } from './users.service';

// Other modules reach users only through CommandBus/QueryBus; UsersService
// is not exported.
@Module({
  providers: [
    UsersService,
    CreateUserHandler,
    FindUserByEmailHandler,
    FindUserByIdHandler,
  ],
})
export class UsersModule {}
