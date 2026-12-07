import { addDays, addHours, startOfHour, subHours } from 'date-fns';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app, loginAs } from '../helpers/api';
import {
  adminCredentials,
  createTeamMember,
  createUsers,
  insertShift,
  viewerCredentials,
} from '../helpers/fixtures';
import {
  DATABASE_SETUP_TIMEOUT_MS,
  clearDatabase,
  startTestDatabase,
  stopTestDatabase,
} from '../helpers/testDatabase';

type Agent = Awaited<ReturnType<typeof loginAs>>;

let admin: Agent;

function memberNames(body: { data: { name: string }[] }): string[] {
  return body.data.map((member) => member.name);
}

beforeAll(startTestDatabase, DATABASE_SETUP_TIMEOUT_MS);
afterAll(stopTestDatabase);

beforeEach(async () => {
  await clearDatabase();
  await createUsers();
  admin = await loginAs(adminCredentials);
});

describe('GET /api/team-members', () => {
  it('T1: lists active members sorted by name, with pagination', async () => {
    for (const name of ['Noa', 'Avi', 'Dana']) await createTeamMember(name);
    await createTeamMember('Ben', { isActive: false });

    const firstPage = await admin.get('/api/team-members?limit=2').expect(200);
    const secondPage = await admin.get('/api/team-members?limit=2&page=2').expect(200);

    expect(memberNames(firstPage.body)).toEqual(['Avi', 'Dana']);
    expect(memberNames(secondPage.body)).toEqual(['Noa']);
    expect(firstPage.body.pagination).toEqual({ page: 1, limit: 2, total: 3, totalPages: 2 });
  });

  it('T2: returns the shift in progress as the next shift, and counts it', async () => {
    const memberId = await createTeamMember('Dana');
    const now = new Date();
    const activeShiftId = await insertShift(memberId, {
      start: subHours(now, 1),
      end: addHours(now, 3),
    });
    await insertShift(memberId, { start: addDays(now, 1), end: addHours(addDays(now, 1), 4) });

    const res = await admin.get('/api/team-members').expect(200);

    expect(res.body.data[0].nextShift.id).toBe(activeShiftId);
    expect(res.body.data[0].upcomingShiftCount).toBe(2);
  });

  it('T3: returns the earliest upcoming shift and does not count ended ones', async () => {
    const memberId = await createTeamMember('Dana');
    const tomorrow = startOfHour(addDays(new Date(), 1));
    await insertShift(memberId, { start: subHours(new Date(), 30), end: subHours(new Date(), 26) });
    await insertShift(memberId, {
      start: addDays(tomorrow, 1),
      end: addHours(addDays(tomorrow, 1), 4),
    });
    const earliestId = await insertShift(memberId, { start: tomorrow, end: addHours(tomorrow, 4) });

    const res = await admin.get('/api/team-members').expect(200);

    expect(res.body.data[0].nextShift).toMatchObject({
      id: earliestId,
      start: tomorrow.toISOString(),
    });
    expect(res.body.data[0].upcomingShiftCount).toBe(2);
  });

  it('T4: returns null and a zero count when the member has no current or upcoming shift', async () => {
    const memberId = await createTeamMember('Dana');
    await insertShift(memberId, { start: subHours(new Date(), 30), end: subHours(new Date(), 26) });

    const res = await admin.get('/api/team-members').expect(200);

    expect(res.body.data[0].nextShift).toBeNull();
    expect(res.body.data[0].upcomingShiftCount).toBe(0);
  });

  it('T5: is readable by a viewer', async () => {
    await createTeamMember('Dana');
    const viewer = await loginAs(viewerCredentials);

    const res = await viewer.get('/api/team-members').expect(200);
    expect(res.body.data).toHaveLength(1);
  });

  it('T6: requires a login', async () => {
    await request(app).get('/api/team-members').expect(401);
  });
});
