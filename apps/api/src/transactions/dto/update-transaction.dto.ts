import { PartialType } from '@nestjs/swagger';
import { CreateTransactionDto } from './create-transaction.dto';

/**
 * Body of `PATCH /transactions/:id`: every field of `CreateTransactionDto`, all optional.
 * `type` and `userId` are not in the DTO: the global whitelist drops them.
 * A field may be omitted, but `null` is validated and answered with 400; only
 * `note`, optional already on create, accepts `null` and is cleared by it.
 */
export class UpdateTransactionDto extends PartialType(CreateTransactionDto, {
  skipNullProperties: false,
}) {}
