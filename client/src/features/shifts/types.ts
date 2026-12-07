import type { TeamMemberSummary } from '../teamMembers/types';

export interface Shift {
  id: string;
  start: Date;
  end: Date;
  member: TeamMemberSummary;
}
