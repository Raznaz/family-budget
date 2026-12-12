import {
  Command,
  CommandHandler,
  EventBus,
  ICommandHandler,
} from '@nestjs/cqrs';
import type { User } from '../../generated/prisma/client';
import { UserCreatedEvent } from '../events/user-created.event';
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
  constructor(
    private readonly users: UsersService,
    private readonly events: EventBus,
  ) {}

  async execute({ email, passwordHash, name }: CreateUserCommand) {
    const user = await this.users.create({ email, passwordHash, name });
    // Subscribers run on their own; a failing one cannot fail registration.
    this.events.publish(new UserCreatedEvent(user.id));
    return user;
  }
}
