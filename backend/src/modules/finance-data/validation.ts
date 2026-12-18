import { z } from 'zod';

import { ApiError } from '../../utils/ApiError.js';
import { EXPENSE_CATEGORIES, TRANSACTION_CATEGORIES } from './constants.js';

const finiteAmount = (message: string) =>
  z
    .number()
    .refine(Number.isFinite, message);

const nonNegativeAmount = finiteAmount('Amount must be a finite number.').min(
  0,
  'Amount must be zero or more.',
);

const positiveAmount = finiteAmount('Amount must be a finite number.').refine(
  (value) => value > 0,
  'Amount must be greater than zero.',
);

const calendarDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD format.')
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }, 'Date is not a valid calendar date.')
  .transform((value) => new Date(`${value}T00:00:00.000Z`));

const shortText = z.string().trim().min(1, 'Name is required.').max(120, 'Name is too long.');

export const createTransactionSchema = z
  .object({
    name: shortText,
    category: z.enum(TRANSACTION_CATEGORIES),
    amount: finiteAmount('Amount must be a finite number.').refine(
      (value) => value !== 0,
      'Amount cannot be zero.',
    ),
    date: calendarDate,
  })
  .strict();

export const createGoalSchema = z
  .object({
    name: shortText,
    target: positiveAmount,
    saved: nonNegativeAmount.default(0),
    targetDate: calendarDate,
  })
  .strict();

export const addSavingsSchema = z
  .object({ amount: positiveAmount })
  .strict();

export const replaceBudgetsSchema = z
  .object({
    limits: z
      .array(
        z.object({
          category: z.enum(EXPENSE_CATEGORIES),
          limit: nonNegativeAmount,
        }).strict(),
      )
      .max(EXPENSE_CATEGORIES.length, 'Too many category limits.'),
  })
  .strict()
  .refine(
    (value) => new Set(value.limits.map((item) => item.category)).size === value.limits.length,
    'Each category can appear only once.',
  );

export const updateBillSchema = z
  .object({ paid: z.boolean() })
  .strict();

const parse = <T>(schema: z.ZodType<T>, value: unknown): T => {
  const result = schema.safeParse(value);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    throw new ApiError(400, firstIssue?.message ?? 'Invalid request.');
  }
  return result.data;
};

export const parseCreateTransaction = (value: unknown): z.infer<typeof createTransactionSchema> =>
  parse(createTransactionSchema, value);

export const parseCreateGoal = (value: unknown): z.infer<typeof createGoalSchema> =>
  parse(createGoalSchema, value);

export const parseAddSavings = (value: unknown): z.infer<typeof addSavingsSchema> =>
  parse(addSavingsSchema, value);

export const parseReplaceBudgets = (value: unknown): z.infer<typeof replaceBudgetsSchema> =>
  parse(replaceBudgetsSchema, value);

export const parseUpdateBill = (value: unknown): z.infer<typeof updateBillSchema> =>
  parse(updateBillSchema, value);
