import { applyDecorators } from '@nestjs/common';
import { IsISO8601, Matches } from 'class-validator';

// YYYY-MM-DD, and a real calendar day (rejects 2026-02-30).
export const IsDateOnly = () =>
  applyDecorators(
    Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'must be a date: YYYY-MM-DD' }),
    IsISO8601({ strict: true }),
  );
