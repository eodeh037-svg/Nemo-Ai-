import mongoose from 'mongoose';

import { env } from './env.js';

const SERVER_SELECTION_TIMEOUT_MS = 10_000;
const CONNECT_TIMEOUT_MS = 10_000;
const SOCKET_TIMEOUT_MS = 20_000;
const MAX_POOL_SIZE = 10;
const MAX_IDLE_TIME_MS = 60_000;
const HEARTBEAT_FREQUENCY_MS = 10_000;

let listenersAttached = false;

const redactConnectionString = (value: unknown) => {
  const text = value instanceof Error ? value.message : String(value);
  return text.replace(/mongodb(?:\+srv)?:\/\/[^\s]+/gi, '[redacted MongoDB URI]');
};

const attachConnectionListeners = () => {
  if (listenersAttached) return;

  mongoose.connection.on('error', (error) => {
    console.error('[nemo-ai-backend] MongoDB connection error:', redactConnectionString(error));
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[nemo-ai-backend] MongoDB disconnected.');
  });

  listenersAttached = true;
};

export const connectDatabase = async (): Promise<void> => {
  attachConnectionListeners();

  if (mongoose.connection.readyState === 1) return;

  if (mongoose.connection.readyState === 2) {
    await mongoose.connection.asPromise();
    return;
  }

  try {
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS,
      connectTimeoutMS: CONNECT_TIMEOUT_MS,
      socketTimeoutMS: SOCKET_TIMEOUT_MS,
      maxPoolSize: MAX_POOL_SIZE,
      // Drop idle sockets before Atlas / Render networking closes them silently.
      // A stale socket can hang until socketTimeoutMS, which makes the frontend
      // abort with "Server took too long" even though the DB is reachable.
      maxIdleTimeMS: MAX_IDLE_TIME_MS,
      heartbeatFrequencyMS: HEARTBEAT_FREQUENCY_MS,
      minPoolSize: 0,
    });

    console.log('[nemo-ai-backend] MongoDB connected.');
  } catch (error) {
    console.error('[nemo-ai-backend] MongoDB connection failed:', redactConnectionString(error));
    throw error;
  }
};

export const disconnectDatabase = async (): Promise<void> => {
  if (mongoose.connection.readyState === 0) return;

  await mongoose.disconnect();
};
