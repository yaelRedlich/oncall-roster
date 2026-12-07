import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';

/** The first run downloads a MongoDB binary, so setup gets a generous timeout. */
export const DATABASE_SETUP_TIMEOUT_MS = 120_000;

let replicaSet: MongoMemoryReplSet | undefined;

/** Starts an in-memory single-node replica set (transactions need one) and connects Mongoose. */
export async function startTestDatabase(): Promise<void> {
  replicaSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replicaSet.getUri());
  await mongoose.connection.syncIndexes();
}

export async function stopTestDatabase(): Promise<void> {
  await mongoose.disconnect();
  await replicaSet?.stop();
}

export async function clearDatabase(): Promise<void> {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}
