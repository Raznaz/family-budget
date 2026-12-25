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

/**
 * Binds the `:id` route parameter, which must be a UUID.
 *
 * @returns The parameter decorator.
 * @throws {NotFoundException} 404, at request time: a malformed id, same as an unknown one.
 */
const IdParam = () =>
  Param('id', new ParseUUIDPipe({ errorHttpStatusCode: 404 }));

/**
 * HTTP API at `/api/transactions`. Every route needs a session, so any of them can
 * answer 401. Request bodies and queries are validated by the global `ValidationPipe`.
 */
@ApiTags('transactions')
@ApiCookieAuth('access_token')
@Controller('transactions')
export class TransactionsController {
  /** @param transactions - Service that holds the transaction rules. */
  constructor(private readonly transactions: TransactionsService) {}

  /**
   * `GET /transactions`: lists transactions of one type.
   *
   * @param user - Session owner.
   * @param query - Type and optional date range and category.
   * @returns `{ data }` with the matching transactions, newest first.
   * @throws {UnauthorizedException} 401: no session cookie, invalid or expired token, or deleted user.
   * @throws {BadRequestException} 400: the query fails validation. Also when `dateFrom` is after `dateTo`.
   */
  @Get()
  list(@CurrentUser() user: PublicUser, @Query() query: ListTransactionsQuery) {
    return this.transactions.list(user.id, query);
  }

  /**
   * `GET /transactions/summary`: monthly totals. Declared before `:id`, so that
   * "summary" is not taken for an id.
   *
   * @param user - Session owner.
   * @param query - `month` and `year`.
   * @returns Income, expense and balance of the month.
   * @throws {UnauthorizedException} 401: no session cookie, invalid or expired token, or deleted user.
   * @throws {BadRequestException} 400: the query fails validation.
   */
  @Get('summary')
  summary(
    @CurrentUser() user: PublicUser,
    @Query() query: SummaryTransactionsQuery,
  ) {
    return this.transactions.summary(user.id, query.year, query.month);
  }

  /**
   * `GET /transactions/:id`: one transaction.
   *
   * @param user - Session owner.
   * @param id - Transaction id.
   * @returns The transaction with its category.
   * @throws {UnauthorizedException} 401: no session cookie, invalid or expired token, or deleted user.
   * @throws {NotFoundException} 404: malformed, unknown or foreign id.
   */
  @Get(':id')
  get(@CurrentUser() user: PublicUser, @IdParam() id: string) {
    return this.transactions.get(user.id, id);
  }

  /**
   * `POST /transactions`: creates a transaction (201).
   *
   * @param user - Session owner.
   * @param dto - Request body.
   * @returns The created transaction.
   * @throws {UnauthorizedException} 401: no session cookie, invalid or expired token, or deleted user.
   * @throws {BadRequestException} 400: invalid body or future date.
   * @throws {NotFoundException} 404: unknown or foreign category.
   * @throws {Prisma.PrismaClientKnownRequestError} P2003 (409): the category was
   * deleted during the request.
   */
  @Post()
  create(@CurrentUser() user: PublicUser, @Body() dto: CreateTransactionDto) {
    return this.transactions.create(user.id, dto);
  }

  /**
   * `PATCH /transactions/:id`: partial update.
   *
   * @param user - Session owner.
   * @param id - Transaction id.
   * @param dto - Fields to change.
   * @returns The updated transaction.
   * @throws {UnauthorizedException} 401: no session cookie, invalid or expired token, or deleted user.
   * @throws {BadRequestException} 400: invalid body or future date.
   * @throws {NotFoundException} 404: unknown or foreign transaction or category.
   * @throws {ConflictException} 409: category of another type.
   * @throws {Prisma.PrismaClientKnownRequestError} P2025 (404) or P2003 (409): the
   * transaction or the category was deleted during the request.
   */
  @Patch(':id')
  update(
    @CurrentUser() user: PublicUser,
    @IdParam() id: string,
    @Body() dto: UpdateTransactionDto,
  ) {
    return this.transactions.update(user.id, id, dto);
  }

  /**
   * `DELETE /transactions/:id`: deletes a transaction (204).
   *
   * @param user - Session owner.
   * @param id - Transaction id.
   * @returns Nothing (empty body).
   * @throws {UnauthorizedException} 401: no session cookie, invalid or expired token, or deleted user.
   * @throws {NotFoundException} 404: malformed id.
   * @throws {Prisma.PrismaClientKnownRequestError} P2025 (404): unknown or foreign id.
   */
  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: PublicUser, @IdParam() id: string) {
    return this.transactions.remove(user.id, id);
  }
}
