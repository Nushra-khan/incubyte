import { z } from 'zod';

/** A profile photo as a small PNG, JPEG or WebP data URL. The browser resizes photos before upload. */
const avatar = z
  .string()
  .max(70_000, 'The photo is too large. Choose a smaller image.')
  .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/, 'The photo must be a PNG, JPEG or WebP image.')
  .nullable();

/** Optional text: trimmed, and empty text means "clear it" (stored as null). */
const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} can be at most ${max} characters.`)
    .nullable()
    .transform((value) => (value ? value : null));

// Unknown keys such as role, email or name are stripped, so they can never be changed here.
// The display name is rebuilt from prefix, first name, last name and suffix.
export const updateProfileSchema = z
  .object({
    prefix: optionalText(20, 'Prefix').optional(),
    firstName: z
      .string()
      .trim()
      .min(1, 'First name is required.')
      .max(60, 'First name can be at most 60 characters.')
      .optional(),
    lastName: optionalText(60, 'Last name').optional(),
    suffix: optionalText(20, 'Suffix').optional(),
    socialHandle: optionalText(100, 'Social handle')
      .refine((value) => value === null || !/\s/.test(value), 'Social handle cannot contain spaces.')
      .optional(),
    address: optionalText(300, 'Address').optional(),
    avatar: avatar.optional(),
  })
  .refine((input) => Object.values(input).some((value) => value !== undefined), {
    message: 'Provide at least one detail to update.',
  });

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
