import mongoose, { type ClientSession } from 'mongoose';

/**
 * Runs `work` inside a MongoDB transaction and returns its result.
 * Transient errors (e.g. write conflicts) are retried automatically by withTransaction.
 */
export async function runInTransaction<T>(
  work: (session: ClientSession) => Promise<T>,
): Promise<T> {
  const session = await mongoose.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}
