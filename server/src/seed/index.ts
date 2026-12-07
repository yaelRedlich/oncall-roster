import { addHours, startOfHour } from 'date-fns';
import mongoose, { type Types } from 'mongoose';
import { env } from '../config/env';
import { UserRole } from '../constants/roles';
import { connectDb, disconnectDb } from '../db/connect';
import { ShiftModel } from '../models/shift.model';
import { TeamMemberModel } from '../models/teamMember.model';
import { UserModel } from '../models/user.model';
import { logger } from '../utils/logger';
import { hashPassword } from '../utils/password';
import { buildShiftPlan, seedTeamMembers, seedUsers } from './seedData';

/**
 * Resets the database and fills it with demo data.
 * Shift times are relative to the moment the seed runs, so there is always someone on call now.
 *
 *   npm run seed
 */
async function seed(): Promise<void> {
  await connectDb(env.MONGO_URI);
  await resetDatabase();

  const adminId = await createUsers();
  const memberIds = await createTeamMembers();
  const shiftCount = await createShifts(memberIds, adminId);

  logger.info(
    { users: seedUsers.length, teamMembers: memberIds.length, shifts: shiftCount },
    'Database seeded',
  );
  for (const { email, password, role } of seedUsers) {
    logger.info(`Login (${role}): ${email} / ${password}`);
  }
}

/** Drops all data and recreates the indexes defined in the schemas. */
async function resetDatabase(): Promise<void> {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.syncIndexes();
}

/** Creates the seed users and returns the admin's id (used as the shifts' creator). */
async function createUsers(): Promise<Types.ObjectId> {
  const usersWithHashes = await Promise.all(
    seedUsers.map(async ({ password, ...user }) => ({
      ...user,
      passwordHash: await hashPassword(password),
    })),
  );
  const users = await UserModel.insertMany(usersWithHashes);

  const admin = users.find((user) => user.role === UserRole.Admin);
  if (!admin) throw new Error('Seed data must contain an admin user');
  return admin._id;
}

async function createTeamMembers(): Promise<Types.ObjectId[]> {
  const members = await TeamMemberModel.insertMany(seedTeamMembers);
  return members.map((member) => member._id);
}

async function createShifts(
  memberIds: Types.ObjectId[],
  createdBy: Types.ObjectId,
): Promise<number> {
  const anchor = startOfHour(new Date());

  const shifts = buildShiftPlan(memberIds.length).map(
    ({ memberIndex, startOffsetHours, durationHours }) => {
      const memberId = memberIds[memberIndex];
      if (!memberId) throw new Error(`No team member at index ${memberIndex}`);

      const start = addHours(anchor, startOffsetHours);
      return { memberId, start, end: addHours(start, durationHours), createdBy };
    },
  );

  await ShiftModel.insertMany(shifts);
  return shifts.length;
}

seed()
  .catch((err: unknown) => {
    logger.fatal({ err }, 'Seed failed');
    process.exitCode = 1;
  })
  .finally(() => disconnectDb());
