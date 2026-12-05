import { Prisma, type PrismaClient } from '../../generated/prisma/client.js';

export interface ProfileRecord {
  id: string;
  email: string;
  name: string;
  role: string | null;
  emailVerified: boolean;
}

/** Persistence boundary: the service depends on this interface, not on Prisma. */
export interface ProfileRepository {
  findById(id: string): Promise<ProfileRecord | null>;
  updateName(id: string, name: string): Promise<ProfileRecord | null>;
}

const PROFILE_FIELDS = {
  id: true,
  email: true,
  name: true,
  role: true,
  emailVerified: true,
} satisfies Prisma.UserSelect;

// Prisma error code for "record to update does not exist".
const RECORD_NOT_FOUND_CODE = 'P2025';

export function createPrismaProfileRepository(prisma: PrismaClient): ProfileRepository {
  return {
    findById: (id) => prisma.user.findUnique({ where: { id }, select: PROFILE_FIELDS }),

    async updateName(id, name) {
      try {
        return await prisma.user.update({ where: { id }, data: { name }, select: PROFILE_FIELDS });
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === RECORD_NOT_FOUND_CODE
        ) {
          return null;
        }
        throw error;
      }
    },
  };
}
