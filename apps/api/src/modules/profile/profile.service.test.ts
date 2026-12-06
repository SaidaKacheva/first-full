import { USER_ROLE } from '@strainer/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ProfileRecord, ProfileRepository } from './profile.repository.js';
import { createProfileService, type ProfileService } from './profile.service.js';

const ID = '7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11';

const record: ProfileRecord = {
  id: ID,
  email: 'alice@example.com',
  name: 'Alice',
  role: 'admin',
  emailVerified: true,
};

function createRepositoryMock() {
  return {
    findById: vi.fn<ProfileRepository['findById']>(),
    updateName: vi.fn<ProfileRepository['updateName']>(),
  } satisfies ProfileRepository;
}

describe('ProfileService', () => {
  let repository: ReturnType<typeof createRepositoryMock>;
  let service: ProfileService;

  beforeEach(() => {
    repository = createRepositoryMock();
    service = createProfileService(repository);
  });

  it('maps the user name to displayName', async () => {
    repository.findById.mockResolvedValue(record);

    await expect(service.get(ID)).resolves.toEqual({
      id: ID,
      email: 'alice@example.com',
      displayName: 'Alice',
      role: USER_ROLE.Admin,
      emailVerified: true,
    });
  });

  it.each([null, 'superuser'])('treats role %j as a regular user', async (role) => {
    repository.findById.mockResolvedValue({ ...record, role });

    await expect(service.get(ID)).resolves.toMatchObject({ role: USER_ROLE.User });
  });

  it('throws 404 when the user no longer exists', async () => {
    repository.findById.mockResolvedValue(null);

    await expect(service.get(ID)).rejects.toMatchObject({ status: 404 });
  });

  it('updates the display name', async () => {
    repository.updateName.mockResolvedValue({ ...record, name: 'Alicia' });

    await expect(service.update(ID, { displayName: 'Alicia' })).resolves.toMatchObject({
      displayName: 'Alicia',
    });
    expect(repository.updateName).toHaveBeenCalledWith(ID, 'Alicia');
  });

  it('throws 404 when updating a user that no longer exists', async () => {
    repository.updateName.mockResolvedValue(null);

    await expect(service.update(ID, { displayName: 'Alicia' })).rejects.toMatchObject({
      status: 404,
    });
  });
});
