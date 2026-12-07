import { addDays, addHours, startOfHour } from 'date-fns';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose, { Types } from 'mongoose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ShiftModel } from '../../src/models/shift.model';
import { TeamMemberModel } from '../../src/models/teamMember.model';
import { createShift } from '../../src/services/shift.service';

const CONCURRENT_REQUESTS = 5;
const SETUP_TIMEOUT_MS = 120_000; // the first run downloads a MongoDB binary

let replicaSet: MongoMemoryReplSet;

beforeAll(async () => {
  replicaSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replicaSet.getUri());
  await Promise.all([ShiftModel.init(), TeamMemberModel.init()]);
}, SETUP_TIMEOUT_MS);

afterAll(async () => {
  await mongoose.disconnect();
  await replicaSet.stop();
});

async function createMember(name: string): Promise<string> {
  const member = await TeamMemberModel.create({
    name,
    jobTitle: 'Engineer',
    email: `${name.toLowerCase()}@example.com`,
    phone: '050-0000000',
  });
  return member._id.toString();
}

describe('concurrent shift creation', () => {
  const createdBy = new Types.ObjectId().toString();
  const start = startOfHour(addDays(new Date(), 1));

  it('lets only one of several overlapping requests for the same member succeed', async () => {
    const memberId = await createMember('Dana');

    const results = await Promise.allSettled(
      Array.from({ length: CONCURRENT_REQUESTS }, (_, i) =>
        createShift({ memberId, start: addHours(start, i), end: addHours(start, i + 8) }, createdBy),
      ),
    );

    const rejected = results.filter((result) => result.status === 'rejected');
    expect(results.length - rejected.length).toBe(1);
    for (const result of rejected) {
      expect(result.reason).toMatchObject({ code: 'SHIFT_OVERLAP' });
    }
    expect(await ShiftModel.countDocuments({ memberId })).toBe(1);
  });

  it('lets overlapping shifts for different members all succeed', async () => {
    const memberIds = await Promise.all(['Yossi', 'Noa', 'Avi'].map(createMember));

    const results = await Promise.allSettled(
      memberIds.map((memberId) => createShift({ memberId, start, end: addHours(start, 8) }, createdBy)),
    );

    expect(results.every((result) => result.status === 'fulfilled')).toBe(true);
  });
});
