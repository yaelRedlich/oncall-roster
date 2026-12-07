export interface TeamMemberSummary {
  id: string;
  name: string;
  jobTitle: string;
  email: string;
  phone: string;
}

export interface NextShift {
  id: string;
  start: Date;
  end: Date;
}

export interface UpcomingShiftsSummary {
  /** The shift in progress, otherwise the next upcoming one. */
  nextShift: NextShift;
  /** Shifts that have not ended yet, including the one in progress. */
  upcomingShiftCount: number;
}

/** A team member as returned by the team members list. */
export interface TeamMemberDto extends TeamMemberSummary {
  nextShift: NextShift | null;
  upcomingShiftCount: number;
}
