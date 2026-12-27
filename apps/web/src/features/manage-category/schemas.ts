import type { useTranslations } from 'next-intl';
import { z } from 'zod';

type Translate = ReturnType<typeof useTranslations<'category.validation'>>;

// Icon and colour are picked from lists the API serves and validates, so the
// form only checks that something is chosen.
export function createCategorySchema(t: Translate) {
  return z.object({
    name: z.string().trim().min(1, t('nameRequired')).max(30, t('nameMax')),
    icon: z.string().min(1, t('iconRequired')),
    color: z.string().min(1, t('colorRequired')),
  });
}

export type CategoryValues = z.input<ReturnType<typeof createCategorySchema>>;
