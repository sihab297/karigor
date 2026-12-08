import { z } from 'zod';
import { nameField, phoneField } from './auth.validators';

// send only what changes; the current password is needed only for a new phone number
export const accountSchema = z.object({
  name: nameField.optional(),
  phone: phoneField.optional(),
  currentPassword: z.string().optional(),
});

export type AccountInput = z.infer<typeof accountSchema>;
