import mongoose from 'mongoose';
import { logger } from '../utils/logger';

export async function connectDb(uri: string): Promise<void> {
  mongoose.set('strictQuery', true);

  await mongoose.connect(uri, {
    // Fail fast instead of hanging if MongoDB is unreachable
    serverSelectionTimeoutMS: 5000,
  });

  logger.info('Connected to MongoDB');
}

export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect();
  logger.info('Disconnected from MongoDB');
}

/** Returns true if MongoDB answers a ping. Used by the /health endpoint. */
export async function pingDb(): Promise<boolean> {
  const db = mongoose.connection.db;
  if (mongoose.connection.readyState !== mongoose.ConnectionStates.connected || !db) {
    return false;
  }
  try {
    await db.admin().ping();
    return true;
  } catch {
    return false;
  }
}
