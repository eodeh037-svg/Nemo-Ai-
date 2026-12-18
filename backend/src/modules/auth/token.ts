import { randomBytes, createHash } from 'node:crypto';

import jwt, { type JwtPayload } from 'jsonwebtoken';
import { z } from 'zod';

import { env } from '../../config/env.js';
import { parseDuration } from '../../utils/duration.js';
import { ApiError } from '../../utils/ApiError.js';
import type { PublicUser } from './auth.types.js';

const ALGORITHM = 'HS256';
const accessExpiresInSeconds = parseDuration(env.JWT_ACCESS_TTL) / 1000;
const refreshExpiresInSeconds = parseDuration(env.JWT_REFRESH_TTL) / 1000;

const verifyOptions: jwt.VerifyOptions = {
  algorithms: [ALGORITHM],
  issuer: env.JWT_ISSUER,
  audience: env.JWT_AUDIENCE,
};

const accessClaimsSchema = z.object({
  sub: z.string().min(1),
  type: z.literal('access'),
  name: z.string(),
  email: z.string(),
  emailVerified: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
  iat: z.number(),
  exp: z.number(),
});

const refreshClaimsSchema = z.object({
  sub: z.string().min(1),
  type: z.literal('refresh'),
  jti: z.string().min(1),
  iat: z.number(),
  exp: z.number(),
});

export type AccessClaims = z.infer<typeof accessClaimsSchema>;
export type RefreshClaims = z.infer<typeof refreshClaimsSchema>;

export const getAccessExpiresIn = (): number => accessExpiresInSeconds;
export const getRefreshExpiresAt = (): Date => new Date(Date.now() + refreshExpiresInSeconds * 1000);

export const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex');

export const signAccessToken = (user: PublicUser): string =>
  jwt.sign(
    {
      sub: user.id,
      type: 'access',
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    },
    env.JWT_ACCESS_SECRET,
    {
      algorithm: ALGORITHM,
      expiresIn: accessExpiresInSeconds,
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
    },
  );

export const signRefreshToken = (userId: string): string =>
  jwt.sign(
    {
      sub: userId,
      type: 'refresh',
      jti: randomBytes(32).toString('base64url'),
    },
    env.JWT_REFRESH_SECRET,
    {
      algorithm: ALGORITHM,
      expiresIn: refreshExpiresInSeconds,
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
    },
  );

const parseClaims = <T>(token: string, secret: string, schema: z.ZodType<T>, message: string): T => {
  try {
    const decoded: string | JwtPayload = jwt.verify(token, secret, verifyOptions);
    const parsed = schema.safeParse(decoded);
    if (!parsed.success) throw new ApiError(401, message);
    return parsed.data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(401, message);
  }
};

export const verifyAccessToken = (token: string): AccessClaims =>
  parseClaims(token, env.JWT_ACCESS_SECRET, accessClaimsSchema, 'Invalid or expired access token.');

export const verifyRefreshToken = (token: string): RefreshClaims =>
  parseClaims(token, env.JWT_REFRESH_SECRET, refreshClaimsSchema, 'Invalid or expired refresh token.');
