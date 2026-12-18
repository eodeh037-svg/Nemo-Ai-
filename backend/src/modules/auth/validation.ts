import { z } from 'zod';

import { ApiError } from '../../utils/ApiError.js';

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().max(254),
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(128),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

const parse = <T>(schema: z.ZodType<T>, value: unknown): T => {
  const result = schema.safeParse(value);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    throw new ApiError(400, firstIssue?.message ?? 'Invalid request.');
  }
  return result.data;
};

export const parseRegisterInput = (value: unknown) => parse(registerSchema, value);
export const parseLoginInput = (value: unknown) => parse(loginSchema, value);
export const parseRefreshInput = (value: unknown) => parse(refreshSchema, value);
