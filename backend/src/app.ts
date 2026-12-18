import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';

import { env } from './config/env.js';
import authRoutes from './modules/auth/auth.routes.js';
import chatRoutes from './modules/chat/chat.routes.js';
import financialProfileRoutes from './modules/financial-profile/financialProfile.routes.js';
import financeDataRoutes from './modules/finance-data/financeData.routes.js';

const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(
  cors({
    origin: env.CLIENT_URL,
  }),
);
app.use(express.json({ limit: '10kb' }));

app.use('/api/auth', authRoutes);
app.use('/api/financial-profile', financialProfileRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/finance-data', financeDataRoutes);

app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'Nemo AI backend is healthy.',
    timestamp: new Date().toISOString(),
    environment: env.NODE_ENV,
  });
});

app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: 'Route not found.',
  });
});

const getErrorStatus = (error: unknown): number => {
  if (typeof error !== 'object' || error === null) return 500;

  if ('statusCode' in error && typeof error.statusCode === 'number') return error.statusCode;
  if ('status' in error && typeof error.status === 'number') return error.status;
  if ('type' in error && error.type === 'entity.too.large') return 413;
  if (error instanceof SyntaxError && 'body' in error) return 400;

  return 500;
};

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const statusCode = getErrorStatus(err);

  const message =
    statusCode >= 500
      ? 'Internal server error.'
      : err instanceof Error && err.message
        ? err.message
        : 'Request failed.';

  if (env.NODE_ENV !== 'test') {
    console.error('[nemo-ai-backend] Unhandled error:', err instanceof Error ? err.message : 'Unknown error');
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
});

export { app };
