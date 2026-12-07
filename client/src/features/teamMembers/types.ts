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

export interface TeamMember extends TeamMemberSummary {
  /** The shift in progress, otherwise the next upcoming one. */
  nextShift: NextShift | null;
  /** Shifts that have not ended yet, including the one in progress. */
  upcomingShiftCount: number;
}
