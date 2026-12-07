import type { TeamMemberSummary } from './teamMember';

/** A shift as returned to the client. */
export interface ShiftDto {
  id: string;
  start: Date;
  end: Date;
  member: TeamMemberSummary;
}

/** A shift as used by business rules. */
export interface ShiftRecord {
  id: string;
  memberId: string;
  start: Date;
  end: Date;
}

export interface ShiftTimes {
  start: Date;
  end: Date;
}
