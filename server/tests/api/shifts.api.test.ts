import { addDays, addHours, addSeconds, startOfHour, subHours } from 'date-fns';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { MAX_SHIFT_DURATION_HOURS } from '../../src/constants/shift';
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

const futureStart = () => startOfHour(addDays(new Date(), 2));

function shiftBody(memberId: string, start: Date, durationHours = 5) {
  return {
    memberId,
    start: start.toISOString(),
    end: addHours(start, durationHours).toISOString(),
  };
}

let admin: Agent;
let memberId: string;

beforeAll(startTestDatabase, DATABASE_SETUP_TIMEOUT_MS);
afterAll(stopTestDatabase);

beforeEach(async () => {
  await clearDatabase();
  await createUsers();
  memberId = await createTeamMember();
  admin = await loginAs(adminCredentials);
});

describe('access control', () => {
  it('rejects requests without a login', async () => {
    await request(app).get('/api/shifts').expect(401);
  });

  it('S11: rejects writes by a viewer', async () => {
    const viewer = await loginAs(viewerCredentials);

    await viewer.get('/api/shifts').expect(200);
    await viewer.post('/api/shifts').send(shiftBody(memberId, futureStart())).expect(403);
  });
});

describe('GET /api/shifts', () => {
  it('S1: returns a page of shifts with pagination info and the member details', async () => {
    const start = futureStart();
    for (const day of [0, 1, 2]) {
      await insertShift(memberId, {
        start: addDays(start, day),
        end: addHours(addDays(start, day), 4),
      });
    }

    const res = await admin.get('/api/shifts?page=2&limit=2').expect(200);

    expect(res.body.pagination).toEqual({ page: 2, limit: 2, total: 3, totalPages: 2 });
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].member).toMatchObject({ id: memberId, name: 'Dana' });
  });

  it('excludes ended shifts by default and includes them with scope=all', async () => {
    const yesterday = subHours(new Date(), 30);
    await insertShift(memberId, { start: yesterday, end: addHours(yesterday, 4) });

    const upcoming = await admin.get('/api/shifts').expect(200);
    const all = await admin.get('/api/shifts?scope=all').expect(200);

    expect(upcoming.body.pagination.total).toBe(0);
    expect(all.body.pagination.total).toBe(1);
  });

  it('filters by member', async () => {
    const otherMemberId = await createTeamMember('Yossi');
    await insertShift(memberId, { start: futureStart(), end: addHours(futureStart(), 4) });
    await insertShift(otherMemberId, { start: futureStart(), end: addHours(futureStart(), 4) });

    const res = await admin.get(`/api/shifts?memberId=${otherMemberId}`).expect(200);

    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].member.id).toBe(otherMemberId);
  });

  it('rejects a limit above the maximum', async () => {
    await admin.get('/api/shifts?limit=500').expect(400);
  });
});

describe('GET /api/shifts/current and /range', () => {
  it('S2: returns only the shifts in progress right now', async () => {
    const now = new Date();
    await insertShift(memberId, { start: subHours(now, 1), end: addHours(now, 1) });
    await insertShift(memberId, { start: addHours(now, 2), end: addHours(now, 4) });

    const res = await admin.get('/api/shifts/current').expect(200);

    expect(res.body.data).toHaveLength(1);
  });

  it('returns shifts overlapping the requested range', async () => {
    const start = futureStart();
    await insertShift(memberId, { start, end: addHours(start, 4) });
    const from = addHours(start, 2).toISOString();
    const to = addHours(start, 6).toISOString();

    const res = await admin.get('/api/shifts/range').query({ from, to }).expect(200);

    expect(res.body.data).toHaveLength(1);
  });
});

describe('POST /api/shifts', () => {
  it('S3: creates a shift and returns it with the member', async () => {
    const body = shiftBody(memberId, futureStart());

    const res = await admin.post('/api/shifts').send(body).expect(201);

    expect(res.body.data).toMatchObject({
      start: body.start,
      end: body.end,
      member: { id: memberId },
    });
  });

  it('S4: rejects an overlapping shift for the same member', async () => {
    const body = shiftBody(memberId, futureStart());
    await admin.post('/api/shifts').send(body).expect(201);

    const res = await admin.post('/api/shifts').send(body).expect(409);
    expect(res.body.error.code).toBe('SHIFT_OVERLAP');
  });

  it('allows overlapping shifts for different members', async () => {
    const otherMemberId = await createTeamMember('Yossi');
    await admin.post('/api/shifts').send(shiftBody(memberId, futureStart())).expect(201);
    await admin.post('/api/shifts').send(shiftBody(otherMemberId, futureStart())).expect(201);
  });

  it.each([
    { name: 'S5: a start in the past', body: () => shiftBody(memberId, subHours(new Date(), 5)) },
    {
      name: 'S6: a time with seconds',
      body: () => ({
        ...shiftBody(memberId, futureStart()),
        end: addSeconds(addHours(futureStart(), 3), 30).toISOString(),
      }),
    },
    {
      name: 'S7: a shift longer than the maximum',
      body: () => shiftBody(memberId, futureStart(), MAX_SHIFT_DURATION_HOURS + 1),
    },
    { name: 'an invalid member id', body: () => shiftBody('not-an-id', futureStart()) },
  ])('rejects $name with 400', async ({ body }) => {
    await admin.post('/api/shifts').send(body()).expect(400);
  });

  it('rejects an unknown team member with 404', async () => {
    const unknownMemberId = '6754c3b2c3d4e5f6a7b8c9d9';
    await admin.post('/api/shifts').send(shiftBody(unknownMemberId, futureStart())).expect(404);
  });
});

describe('PATCH and DELETE /api/shifts/:id', () => {
  it('S8: updates the end of an upcoming shift', async () => {
    const created = await admin
      .post('/api/shifts')
      .send(shiftBody(memberId, futureStart()))
      .expect(201);
    const newEnd = addHours(futureStart(), 2).toISOString();

    const res = await admin
      .patch(`/api/shifts/${created.body.data.id}`)
      .send({ end: newEnd })
      .expect(200);

    expect(res.body.data.end).toBe(newEnd);
  });

  it('S9: deletes an upcoming shift', async () => {
    const created = await admin
      .post('/api/shifts')
      .send(shiftBody(memberId, futureStart()))
      .expect(201);

    await admin.delete(`/api/shifts/${created.body.data.id}`).expect(204);

    const list = await admin.get('/api/shifts').expect(200);
    expect(list.body.pagination.total).toBe(0);
  });

  it('S10: rejects deleting a shift that has ended', async () => {
    const yesterday = subHours(new Date(), 30);
    const shiftId = await insertShift(memberId, { start: yesterday, end: addHours(yesterday, 4) });

    const res = await admin.delete(`/api/shifts/${shiftId}`).expect(409);
    expect(res.body.error.code).toBe('SHIFT_ENDED');
  });

  it('rejects an invalid shift id', async () => {
    await admin.patch('/api/shifts/abc').send({ end: futureStart().toISOString() }).expect(400);
  });

  it('returns 404 for a shift that does not exist', async () => {
    await admin.delete('/api/shifts/6754b9b2c3d4e5f6a7b8c9d9').expect(404);
  });
});
