import { Transform } from 'class-transformer';

// Emails are compared case-insensitively, but the DB unique index is
// case-sensitive, so we always store the normalized form.
export const NormalizeEmail = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  );
