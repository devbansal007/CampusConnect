import mongoose from 'mongoose';
import { env } from './env.ts';

let isMongoConnected = false;

export async function connectDatabase(): Promise<'mongodb' | 'local-persistent'> {
  if (!env.mongoUri) {
    isMongoConnected = false;
    return 'local-persistent';
  }

  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    isMongoConnected = true;
    return 'mongodb';
  } catch (err) {
    console.warn(
      'MongoDB connection failed, falling back to local persistent store:',
      err instanceof Error ? err.message : String(err)
    );
    isMongoConnected = false;
    return 'local-persistent';
  }
}

export function usingMongo(): boolean {
  return isMongoConnected && mongoose.connection.readyState === 1;
}
