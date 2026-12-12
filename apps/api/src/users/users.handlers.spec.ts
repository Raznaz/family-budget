import type { EventBus } from '@nestjs/cqrs';
import type { PrismaService } from '../prisma/prisma.service';
import {
  CreateUserCommand,
  CreateUserHandler,
} from './commands/create-user.command';
import {
  FindUserByEmailHandler,
  FindUserByEmailQuery,
} from './queries/find-user-by-email.query';
import {
  FindUserByIdHandler,
  FindUserByIdQuery,
} from './queries/find-user-by-id.query';
import { UserCreatedEvent } from './events/user-created.event';
import { UsersService } from './users.service';

describe('users handlers', () => {
  const user = { id: 'u1', email: 'a@b.c' };
  const prisma = {
    user: {
      create: jest.fn().mockResolvedValue(user),
      findUnique: jest.fn().mockResolvedValue(user),
    },
  };
  const users = new UsersService(prisma as unknown as PrismaService);
  const events = { publish: jest.fn() };
  const eventBus = events as unknown as EventBus;

  beforeEach(() => jest.clearAllMocks());

  it('CreateUserHandler creates the user and returns it as is', async () => {
    const result = await new CreateUserHandler(users, eventBus).execute(
      new CreateUserCommand('a@b.c', 'hash', 'Ann'),
    );
    expect(result).toBe(user);
    expect(prisma.user.create).toHaveBeenCalledWith({
      data: { email: 'a@b.c', passwordHash: 'hash', name: 'Ann' },
    });
  });

  it('CreateUserHandler publishes UserCreatedEvent with the new id', async () => {
    await new CreateUserHandler(users, eventBus).execute(
      new CreateUserCommand('a@b.c', 'hash'),
    );
    expect(events.publish).toHaveBeenCalledWith(new UserCreatedEvent('u1'));
  });

  it('FindUserByEmailHandler looks up by email', async () => {
    const result = await new FindUserByEmailHandler(users).execute(
      new FindUserByEmailQuery('a@b.c'),
    );
    expect(result).toBe(user);
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: 'a@b.c' },
    });
  });

  it('FindUserByIdHandler looks up by id and passes null through', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(null);
    const result = await new FindUserByIdHandler(users).execute(
      new FindUserByIdQuery('missing'),
    );
    expect(result).toBeNull();
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: 'missing' },
    });
  });
});
