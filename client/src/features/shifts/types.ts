import type { TeamMemberSummary } from '../teamMembers/types';

export const ShiftScope = {
  Upcoming: 'upcoming',
  All: 'all',
} as const;

export type ShiftScope = (typeof ShiftScope)[keyof typeof ShiftScope];

export const ShiftStatus = {
  Upcoming: 'upcoming',
  Active: 'active',
  Ended: 'ended',
} as const;

export type ShiftStatus = (typeof ShiftStatus)[keyof typeof ShiftStatus];

export interface Shift {
  id: string;
  start: Date;
  end: Date;
  member: TeamMemberSummary;
}

/** What the form sends to create or update a shift. */
export interface ShiftInput {
  memberId: string;
  start: Date;
  end: Date;
}

export interface ShiftListParams {
  page: number;
  limit: number;
  scope: ShiftScope;
  memberId?: string;
}
