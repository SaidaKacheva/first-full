import { z } from 'zod';

import { displayNameSchema } from './auth.js';

export const USER_ROLE = { User: 'user', Admin: 'admin' } as const;

export type UserRole = (typeof USER_ROLE)[keyof typeof USER_ROLE];

export const userRoleSchema = z.enum(USER_ROLE);

export const profileSchema = z.object({
  id: z.uuid(),
  email: z.email(),
  displayName: z.string(),
  role: userRoleSchema,
  emailVerified: z.boolean(),
});

export const updateProfileSchema = z.object({
  displayName: displayNameSchema,
});

export type Profile = z.infer<typeof profileSchema>;
export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;
