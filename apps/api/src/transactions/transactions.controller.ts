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
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { ListTransactionsQuery } from './dto/list-transactions.query';
import { SummaryTransactionsQuery } from './dto/summary-transactions.query';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { TransactionsService } from './transactions.service';

// A malformed id is "not found", same as an unknown one.
const IdParam = () =>
  Param('id', new ParseUUIDPipe({ errorHttpStatusCode: 404 }));

@ApiTags('transactions')
@ApiCookieAuth('access_token')
@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactions: TransactionsService) {}

  @Get()
  list(@CurrentUser() user: PublicUser, @Query() query: ListTransactionsQuery) {
    return this.transactions.list(user.id, query);
  }

  // Declared before ':id' so "summary" is not taken for an id.
  @Get('summary')
  summary(
    @CurrentUser() user: PublicUser,
    @Query() query: SummaryTransactionsQuery,
  ) {
    return this.transactions.summary(user.id, query.year, query.month);
  }

  @Get(':id')
  get(@CurrentUser() user: PublicUser, @IdParam() id: string) {
    return this.transactions.get(user.id, id);
  }

  @Post()
  create(@CurrentUser() user: PublicUser, @Body() dto: CreateTransactionDto) {
    return this.transactions.create(user.id, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: PublicUser,
    @IdParam() id: string,
    @Body() dto: UpdateTransactionDto,
  ) {
    return this.transactions.update(user.id, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: PublicUser, @IdParam() id: string) {
    return this.transactions.remove(user.id, id);
  }
}
