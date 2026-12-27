import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';
import { IsDateOnly } from './is-date-only';

/**
 * Body of `POST /transactions`. The `ValidationPipe` answers 400 when a field is
 * invalid and drops unknown fields such as `type` or `userId`.
 */
export class CreateTransactionDto {
  @ApiProperty({ example: '1500.00', description: '> 0, up to 999999999.99' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'number' ? String(value) : value,
  )
  @Matches(/^(?!0+(\.0+)?$)\d{1,9}(\.\d{1,2})?$/, {
    message: 'amount must be greater than 0, at most 999999999.99',
  })
  amount: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  categoryId: string;

  @ApiProperty({
    example: '2026-12-15',
    description: 'Not later than today in UTC+14',
  })
  @IsDateOnly()
  date: string;

  @ApiPropertyOptional({ type: String, maxLength: 255, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  note?: string | null;
}
