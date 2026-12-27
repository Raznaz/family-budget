import type { useTranslations } from 'next-intl';
import { z } from 'zod';

type Translate = ReturnType<
  typeof useTranslations<'transactionForm.validation'>
>;

// The same pattern the API validates with: above zero, two decimals at most.
const AMOUNT = /^(?!0+(\.0+)?$)\d{1,9}(\.\d{1,2})?$/;

export function transactionSchema(t: Translate, today: string) {
  return z.object({
    // Stays a string: "1 150,50" is sent as "1150.50".
    amount: z
      .string()
      .transform((value) => value.replace(/\s/g, '').replace(',', '.'))
      .pipe(z.string().regex(AMOUNT, t('amount'))),
    // YYYY-MM-DD compares as text; an empty field fails the minimum length.
    date: z
      .string()
      .min(1, t('date'))
      .refine((value) => value <= today, t('date')),
    note: z.string().trim().max(255, t('note')),
  });
}

export type TransactionInput = z.input<ReturnType<typeof transactionSchema>>;
export type TransactionValues = z.output<ReturnType<typeof transactionSchema>>;
