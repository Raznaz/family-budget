import type { IEvent } from '@nestjs/cqrs';

// Published once a user row exists. Other modules subscribe to react (for
// example `categories` creates the starter set); users knows no subscribers.
export class UserCreatedEvent implements IEvent {
  constructor(public readonly userId: string) {}
}
