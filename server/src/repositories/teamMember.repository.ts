import type { ClientSession } from 'mongoose';
import { TeamMemberModel } from '../models/teamMember.model';

/**
 * Writes to the member document inside the transaction, so concurrent shift changes
 * for the same member conflict. Returns false if the member does not exist or is inactive.
 */
export async function lockActiveMember(memberId: string, session: ClientSession): Promise<boolean> {
  const result = await TeamMemberModel.updateOne(
    { _id: memberId, isActive: true },
    { $inc: { shiftLock: 1 } },
    { session },
  );
  return result.matchedCount === 1;
}
