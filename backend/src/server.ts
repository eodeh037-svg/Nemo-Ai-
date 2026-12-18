import http from 'node:http';

import { app } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env } from './config/env.js';

const server = http.createServer(app);

const startServer = async () => {
  await connectDatabase();

  server.listen(env.PORT, () => {
    console.log(`[nemo-ai-backend] Server running on port ${env.PORT} (${env.NODE_ENV})`);
    console.log(`[nemo-ai-backend] Health check: http://localhost:${env.PORT}/api/health`);
  });
};

const shutdown = (signal: string) => {
  console.log(`[nemo-ai-backend] ${signal} received. Shutting down gracefully...`);

  server.close(async (error) => {
    let exitCode = 0;

    if (error) {
      console.error('[nemo-ai-backend] Error during server shutdown:', error);
      exitCode = 1;
    } else {
      console.log('[nemo-ai-backend] Server closed.');
    }

    try {
      await disconnectDatabase();
    } catch (disconnectError) {
      console.error('[nemo-ai-backend] Error during MongoDB shutdown:', disconnectError);
      exitCode = 1;
    }

    process.exit(exitCode);
  });

  setTimeout(() => {
    console.error('[nemo-ai-backend] Forced shutdown after timeout.');
    process.exit(1);
  }, 10_000).unref();
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

server.on('error', (error: NodeJS.ErrnoException) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`[nemo-ai-backend] Port ${env.PORT} is already in use.`);
  } else {
    console.error('[nemo-ai-backend] Failed to start server:', error);
  }
  process.exit(1);
});

startServer().catch((error: unknown) => {
  console.error('[nemo-ai-backend] Failed to start server:', error instanceof Error ? error.message : error);
  process.exit(1);
});
