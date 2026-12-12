import { z } from 'zod';

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ message: 'Enter a valid email address.' }));

// Unknown keys such as "role" are stripped, so nobody can register as an admin.
export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required.').max(100),
  email,
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
  acceptTerms: z.literal(true, { message: 'Accept the Terms and the Privacy Policy to create an account.' }),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required.'),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password.'),
    newPassword: z.string().min(8, 'Password must be at least 8 characters.').max(128),
  })
  .refine((input) => input.newPassword !== input.currentPassword, {
    message: 'Choose a password different from your current one.',
    path: ['newPassword'],
  });

export type RegisterInput = z.infer<typeof registerSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

/** Deleting your account needs your password, so a borrowed device or stolen token alone can't do it. */
export const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Enter your password to delete your account.'),
});

export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>;
