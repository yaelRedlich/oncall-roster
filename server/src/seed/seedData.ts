import { UserRole } from '../constants/roles';

interface SeedUser {
  email: string;
  password: string;
  role: UserRole;
}

interface SeedTeamMember {
  name: string;
  jobTitle: string;
  email: string;
  phone: string;
}

/** A shift described relative to the seed's anchor time (the start of the current hour). */
export interface ShiftPlan {
  memberIndex: number;
  startOffsetHours: number;
  durationHours: number;
}

export const seedUsers: SeedUser[] = [
  { email: 'admin@example.com', password: 'Admin123!', role: UserRole.Admin },
  { email: 'viewer@example.com', password: 'Viewer123!', role: UserRole.Viewer },
];

export const seedTeamMembers: SeedTeamMember[] = [
  {
    name: 'Dana Levi',
    jobTitle: 'Backend Engineer',
    email: 'dana@example.com',
    phone: '050-1000001',
  },
  {
    name: 'Yossi Cohen',
    jobTitle: 'DevOps Engineer',
    email: 'yossi@example.com',
    phone: '050-1000002',
  },
  {
    name: 'Noa Mizrahi',
    jobTitle: 'Frontend Engineer',
    email: 'noa@example.com',
    phone: '050-1000003',
  },
  { name: 'Avi Friedman', jobTitle: 'SRE', email: 'avi@example.com', phone: '050-1000004' },
  {
    name: 'Michal Katz',
    jobTitle: 'Backend Engineer',
    email: 'michal@example.com',
    phone: '050-1000005',
  },
  {
    name: 'Eitan Shapiro',
    jobTitle: 'Team Lead',
    email: 'eitan@example.com',
    phone: '050-1000006',
  },
  {
    name: 'Tamar Ben-David',
    jobTitle: 'QA Engineer',
    email: 'tamar@example.com',
    phone: '050-1000007',
  },
  {
    name: 'Omer Peretz',
    jobTitle: 'Data Engineer',
    email: 'omer@example.com',
    phone: '050-1000008',
  },
];

const SHIFTS_PER_DAY = 2;
const ROTATION_HOURS = 24 / SHIFTS_PER_DAY;
const PAST_DAYS = 5;
const FUTURE_DAYS = 10;

/**
 * Builds the shift schedule:
 * - two members on call right now and one starting later today,
 * - a daily rotation of two 12-hour shifts from PAST_DAYS ago to FUTURE_DAYS ahead.
 * Members rotate so that no member ever has overlapping shifts.
 */
export function buildShiftPlan(memberCount: number): ShiftPlan[] {
  const aroundNow: ShiftPlan[] = [
    { memberIndex: 0, startOffsetHours: -3, durationHours: 8 },
    { memberIndex: 1, startOffsetHours: -1, durationHours: 8 },
    { memberIndex: 2, startOffsetHours: 5, durationHours: 8 },
  ];

  const rotation: ShiftPlan[] = [];
  for (let day = -PAST_DAYS; day <= FUTURE_DAYS; day++) {
    if (day === 0) continue; // today is covered by the shifts above

    for (let slot = 0; slot < SHIFTS_PER_DAY; slot++) {
      rotation.push({
        memberIndex: positiveModulo(day * SHIFTS_PER_DAY + slot, memberCount),
        startOffsetHours: day * 24 + slot * ROTATION_HOURS,
        durationHours: ROTATION_HOURS,
      });
    }
  }

  return [...aroundNow, ...rotation];
}

function positiveModulo(value: number, divisor: number): number {
  return ((value % divisor) + divisor) % divisor;
}
