import { PartialType } from '@nestjs/swagger';
import { CreateTransactionDto } from './create-transaction.dto';

// `type` and `userId` are not in the DTO: the global whitelist drops them.
export class UpdateTransactionDto extends PartialType(CreateTransactionDto) {}
