import { z } from 'zod';

const email = z.string().trim().pipe(z.email('Введите корректный email'));

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Введите пароль'),
});

export const registerSchema = z.object({
  email,
  password: z.string().min(8, 'Минимум 8 символов').max(128),
  name: z.string().trim().max(100, 'Не больше 100 символов').optional(),
});

export type LoginValues = z.input<typeof loginSchema>;
export type RegisterValues = z.input<typeof registerSchema>;
