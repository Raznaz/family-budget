import { Module } from '@nestjs/common';
import { CategoriesController } from './categories.controller';
import { CategoriesService } from './categories.service';
import { SeedDefaultCategoriesHandler } from './seed-default-categories.handler';

// Other modules reach categories only through the buses; the service is not
// exported.
@Module({
  controllers: [CategoriesController],
  providers: [CategoriesService, SeedDefaultCategoriesHandler],
})
export class CategoriesModule {}
