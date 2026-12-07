import { Types } from 'mongoose';
import { UserRole } from '../../src/constants/roles';
import { ShiftModel } from '../../src/models/shift.model';
import { TeamMemberModel } from '../../src/models/teamMember.model';
import { UserModel } from '../../src/models/user.model';
import type { ShiftTimes } from '../../src/types/shift';
import { hashPassword } from '../../src/utils/password';

export const adminCredentials = { email: 'admin@example.com', password: 'Admin123!' };
export const viewerCredentials = { email: 'viewer@example.com', password: 'Viewer123!' };

export async function createUsers(): Promise<void> {
  const users = [
    { ...adminCredentials, role: UserRole.Admin },
    { ...viewerCredentials, role: UserRole.Viewer },
  ];
  await UserModel.insertMany(
    await Promise.all(
      users.map(async ({ email, password, role }) => ({
        email,
        role,
        passwordHash: await hashPassword(password),
      })),
    ),
  );
}

export async function createTeamMember(name = 'Dana', { isActive = true } = {}): Promise<string> {
  const member = await TeamMemberModel.create({
    name,
    jobTitle: 'Engineer',
    email: `${name.toLowerCase()}@example.com`,
    phone: '050-0000000',
    isActive,
  });
  return member._id.toString();
}

/** Inserts a shift directly, bypassing the API rules (e.g. to create past or in-progress shifts). */
export async function insertShift(memberId: string, times: ShiftTimes): Promise<string> {
  const shift = await ShiftModel.create({ memberId, ...times, createdBy: new Types.ObjectId() });
  return shift._id.toString();
}
