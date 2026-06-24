import { z } from 'zod';

const passwordSchema = z
  .string()
  .min(8, 'Das Passwort muss mindestens 8 Zeichen haben.')
  .max(72, 'Das Passwort ist zu lang.');

export const signInSchema = z.object({
  email: z.string().trim().toLowerCase().email('Bitte eine gültige E-Mail-Adresse angeben.'),
  password: z.string().min(1, 'Bitte das Passwort eingeben.'),
});

export type SignInInput = z.infer<typeof signInSchema>;

export const signUpSchema = z.object({
  email: z.string().trim().toLowerCase().email('Bitte eine gültige E-Mail-Adresse angeben.'),
  password: passwordSchema,
  displayName: z.string().trim().min(1, 'Bitte einen Namen angeben.').max(80).optional(),
});

export type SignUpInput = z.infer<typeof signUpSchema>;

export const resetPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Bitte eine gültige E-Mail-Adresse angeben.'),
});

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const updatePasswordSchema = z.object({
  password: passwordSchema,
});

export type UpdatePasswordInput = z.infer<typeof updatePasswordSchema>;
