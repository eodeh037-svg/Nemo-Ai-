import 'dotenv/config';
import { z } from 'zod';

const jwtTtl = z
  .string()
  .regex(/^\d+(s|m|h|d)$/, 'Use a duration like 15m or 7d')
  .refine((value) => Number(value.slice(0, -1)) > 0, 'TTL must be greater than zero');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URL: z.string().url('CLIENT_URL must be a valid URL'),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  JWT_ACCESS_TTL: jwtTtl.default('15m'),
  JWT_REFRESH_TTL: jwtTtl.default('7d'),
  JWT_ISSUER: z.string().min(1, 'JWT_ISSUER is required').default('nemo-ai-backend'),
  JWT_AUDIENCE: z.string().min(1, 'JWT_AUDIENCE is required').default('nemo-ai-client'),
  AI_PROVIDER: z.string().trim().min(1).default('groq'),
  GROQ_MODEL: z.string().trim().min(1).default('openai/gpt-oss-120b'),
  // Optional so existing auth/financial-profile tests and deployments still boot.
  // The chat service reports a configuration error when a request needs it.
  GROQ_API_KEY: z.string().trim().min(1).optional(),
  AI_REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(20_000),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
