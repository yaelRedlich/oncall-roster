import { addDays, addHours, startOfHour } from 'date-fns';
import { Types } from 'mongoose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ShiftModel } from '../../src/models/shift.model';
import { createShift } from '../../src/services/shift.service';
import { createTeamMember } from '../helpers/fixtures';
import {
  DATABASE_SETUP_TIMEOUT_MS,
  startTestDatabase,
  stopTestDatabase,
} from '../helpers/testDatabase';

const CONCURRENT_REQUESTS = 5;

beforeAll(startTestDatabase, DATABASE_SETUP_TIMEOUT_MS);
afterAll(stopTestDatabase);

describe('concurrent shift creation', () => {
  const createdBy = new Types.ObjectId().toString();
  const start = startOfHour(addDays(new Date(), 1));

  it('lets only one of several overlapping requests for the same member succeed', async () => {
    const memberId = await createTeamMember('Dana');

    const results = await Promise.allSettled(
      Array.from({ length: CONCURRENT_REQUESTS }, (_, i) =>
        createShift(
          { memberId, start: addHours(start, i), end: addHours(start, i + 8) },
          createdBy,
        ),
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
    const memberIds = await Promise.all(
      ['Yossi', 'Noa', 'Avi'].map((name) => createTeamMember(name)),
    );

    const results = await Promise.allSettled(
      memberIds.map((memberId) =>
        createShift({ memberId, start, end: addHours(start, 8) }, createdBy),
      ),
    );

    expect(results.every((result) => result.status === 'fulfilled')).toBe(true);
  });
});
