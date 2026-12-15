import { z } from 'zod';

// Icon and colour are picked from lists the API serves and validates, so the
// form only checks that something is chosen.
export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Введите название')
    .max(30, 'Не больше 30 символов'),
  icon: z.string().min(1, 'Выберите иконку'),
  color: z.string().min(1, 'Выберите цвет'),
});

export type CategoryValues = z.input<typeof categorySchema>;
