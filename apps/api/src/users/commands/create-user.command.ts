import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import type { User } from '../../generated/prisma/client';
import { UsersService } from '../users.service';

export class CreateUserCommand extends Command<User> {
  constructor(
    public readonly email: string,
    public readonly passwordHash: string,
    public readonly name?: string,
  ) {
    super();
  }
}

@CommandHandler(CreateUserCommand)
export class CreateUserHandler implements ICommandHandler<CreateUserCommand> {
  constructor(private readonly users: UsersService) {}

  execute({ email, passwordHash, name }: CreateUserCommand) {
    return this.users.create({ email, passwordHash, name });
  }
}
