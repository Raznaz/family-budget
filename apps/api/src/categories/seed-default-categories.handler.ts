import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { UserCreatedEvent } from '../users/events/user-created.event';
import { CategoriesService } from './categories.service';

// A throw here is caught and logged by the event bus: registration is already
// done and must not depend on the starter set.
@EventsHandler(UserCreatedEvent)
export class SeedDefaultCategoriesHandler implements IEventHandler<UserCreatedEvent> {
  constructor(private readonly categories: CategoriesService) {}

  handle({ userId }: UserCreatedEvent) {
    return this.categories.seedDefaults(userId);
  }
}
