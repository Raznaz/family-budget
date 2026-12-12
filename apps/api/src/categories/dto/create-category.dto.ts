import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsString, Length } from 'class-validator';
import { TransactionType } from '../../generated/prisma/client';
import { CATEGORY_COLORS, CATEGORY_ICONS } from '../categories.constants';

export class CreateCategoryDto {
  @ApiProperty({ minLength: 1, maxLength: 30, example: 'Кафе' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @Length(1, 30)
  name: string;

  @ApiProperty({ enum: TransactionType })
  @IsEnum(TransactionType)
  type: TransactionType;

  @ApiProperty({ enum: CATEGORY_ICONS })
  @IsIn(CATEGORY_ICONS)
  icon: string;

  @ApiProperty({ enum: CATEGORY_COLORS })
  @IsIn(CATEGORY_COLORS)
  color: string;
}
