import { z } from 'zod';

/** A profile photo as a small PNG, JPEG or WebP data URL. The browser resizes photos before upload. */
const avatar = z
  .string()
  .max(70_000, 'The photo is too large. Choose a smaller image.')
  .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/, 'The photo must be a PNG, JPEG or WebP image.')
  .nullable();

// Unknown keys such as role or email are stripped, so they can never be changed here.
export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required.').max(100).optional(),
    avatar: avatar.optional(),
  })
  .refine((input) => input.name !== undefined || input.avatar !== undefined, {
    message: 'Provide a name or a photo to update.',
  });

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
