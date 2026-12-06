import { profileSchema, type Profile, type UpdateProfileDto } from '@strainer/shared';

import { apiRequest } from './client';

export const profileApi = {
  update: (data: UpdateProfileDto): Promise<Profile> =>
    apiRequest('/profile', { method: 'PATCH', body: data, schema: profileSchema }),
};
