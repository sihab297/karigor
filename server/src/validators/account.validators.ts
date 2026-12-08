import { z } from 'zod';
import { nameField, passwordField, phoneField } from './auth.validators';

// send only what changes; the current password is needed only for a new phone number
export const accountSchema = z.object({
  name: nameField.optional(),
  phone: phoneField.optional(),
  currentPassword: z.string().optional(),
});

export const passwordChangeSchema = z.object({
  currentPassword: z
    .string({ error: 'Enter your current password' })
    .min(1, 'Enter your current password'),
  newPassword: passwordField,
});

export type AccountInput = z.infer<typeof accountSchema>;
export type PasswordChangeInput = z.infer<typeof passwordChangeSchema>;
