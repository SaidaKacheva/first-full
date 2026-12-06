import { USER_ROLE, userRoleSchema, type Profile, type UpdateProfileDto } from '@strainer/shared';

import { HttpError } from '../../errors/HttpError.js';

import type { ProfileRecord, ProfileRepository } from './profile.repository.js';

export interface ProfileService {
  get(userId: string): Promise<Profile>;
  update(userId: string, data: UpdateProfileDto): Promise<Profile>;
}

export function toProfileDto(record: ProfileRecord): Profile {
  const role = userRoleSchema.safeParse(record.role);

  return {
    id: record.id,
    email: record.email,
    // The display name lives in Better Auth's `users.name` column.
    displayName: record.name,
    // An unknown role gets the least privileges, as in the session layer.
    role: role.success ? role.data : USER_ROLE.User,
    emailVerified: record.emailVerified,
  };
}

// The session exists but its user does not: deleted between the session check and this call.
const profileNotFound = () => HttpError.notFound('Profile not found');

export function createProfileService(repository: ProfileRepository): ProfileService {
  return {
    async get(userId) {
      const record = await repository.findById(userId);
      if (!record) throw profileNotFound();
      return toProfileDto(record);
    },

    async update(userId, data) {
      const record = await repository.updateName(userId, data.displayName);
      if (!record) throw profileNotFound();
      return toProfileDto(record);
    },
  };
}
