import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/current-user.decorator';
import type { PublicUser } from '../users/public-user';
import { CATEGORY_COLORS, CATEGORY_ICONS } from './categories.constants';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { ListCategoriesQuery } from './dto/list-categories.query';
import { UpdateCategoryDto } from './dto/update-category.dto';

// A malformed id is "not found", same as an unknown one.
const IdParam = () =>
  Param('id', new ParseUUIDPipe({ errorHttpStatusCode: 404 }));

@ApiTags('categories')
@ApiCookieAuth('access_token')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get('options')
  options() {
    return { icons: CATEGORY_ICONS, colors: CATEGORY_COLORS };
  }

  @Get()
  list(@CurrentUser() user: PublicUser, @Query() query: ListCategoriesQuery) {
    return this.categories.list(user.id, query.type);
  }

  @Post()
  create(@CurrentUser() user: PublicUser, @Body() dto: CreateCategoryDto) {
    return this.categories.create(user.id, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: PublicUser,
    @IdParam() id: string,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.categories.update(user.id, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: PublicUser, @IdParam() id: string) {
    return this.categories.remove(user.id, id);
  }
}
