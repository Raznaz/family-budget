import { applyDecorators } from '@nestjs/common';
import { IsISO8601, Matches } from 'class-validator';

/**
 * Validator for a real calendar day written as YYYY-MM-DD (rejects 2026-02-30).
 *
 * @returns The property decorator.
 * @throws {BadRequestException} 400, from the `ValidationPipe`: the value is not such a day.
 */
export const IsDateOnly = () =>
  applyDecorators(
    Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'must be a date: YYYY-MM-DD' }),
    IsISO8601({ strict: true }),
  );
