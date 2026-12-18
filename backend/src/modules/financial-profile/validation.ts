import { z } from 'zod';

import { ApiError } from '../../utils/ApiError.js';
import { isValidCurrencyCode, normalizeCurrencyCode } from '../../utils/currency.js';

export const PAY_FREQUENCIES = [
  'weekly',
  'biweekly',
  'twice_monthly',
  'monthly',
  'irregular',
] as const;

const amount = z
  .number()
  .min(0, 'Amount must be zero or more.')
  .refine(Number.isFinite, 'Amount must be a finite number.');

const currencyCode = z
  .string()
  .trim()
  .length(3, 'Currency must be a three-letter ISO 4217 code.')
  .regex(/^[A-Za-z]{3}$/, 'Currency must contain three letters.')
  .transform(normalizeCurrencyCode)
  .refine(isValidCurrencyCode, 'Currency is not a supported ISO 4217 code.');

const answerList = z
  .array(z.string().trim().min(1, 'Answers cannot be empty.').max(120, 'Answers must be 120 characters or fewer.'))
  .max(20, 'Choose no more than 20 answers.');

export const updateFinancialProfileSchema = z
  .object({
    monthlyIncome: amount.optional(),
    currency: currencyCode.optional(),
    payFrequency: z.enum(PAY_FREQUENCIES).optional(),
    monthlyFixedExpenses: amount.optional(),
    monthlyVariableExpenses: amount.optional(),
    monthlySavingsTarget: amount.optional(),
    financialGoals: answerList.optional(),
    financialChallenges: answerList.optional(),
    onboardingStep: z.number().int().min(0).max(7).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, 'At least one profile field is required.');

export const completeFinancialProfileSchema = z
  .object({
    monthlyIncome: amount,
    currency: currencyCode,
    payFrequency: z.enum(PAY_FREQUENCIES),
    monthlyFixedExpenses: amount.default(0),
    monthlyVariableExpenses: amount.default(0),
    monthlySavingsTarget: amount.default(0),
    financialGoals: answerList.default([]),
    financialChallenges: answerList.default([]),
    onboardingStep: z.number().int().min(0).max(7).default(7),
  })
  .strict();

export type UpdateFinancialProfileInput = z.infer<typeof updateFinancialProfileSchema>;
export type CompleteFinancialProfileInput = z.infer<typeof completeFinancialProfileSchema>;

const parse = <T>(schema: z.ZodType<T>, value: unknown): T => {
  const result = schema.safeParse(value);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    throw new ApiError(400, firstIssue?.message ?? 'Invalid request.');
  }
  return result.data;
};

export const parseUpdateFinancialProfile = (value: unknown): UpdateFinancialProfileInput =>
  parse(updateFinancialProfileSchema, value);

export const parseCompleteFinancialProfile = (value: unknown): CompleteFinancialProfileInput =>
  parse(completeFinancialProfileSchema, value);
