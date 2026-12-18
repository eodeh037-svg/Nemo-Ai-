import { model, Schema, type InferSchemaType } from 'mongoose';

import { PAY_FREQUENCIES } from './validation.js';

const financialProfileSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    monthlyIncome: { type: Number, required: true, min: 0, default: 0 },
    currency: { type: String, required: true, trim: true, uppercase: true, default: 'NGN' },
    payFrequency: {
      type: String,
      required: true,
      enum: PAY_FREQUENCIES,
      default: 'monthly',
    },
    monthlyFixedExpenses: { type: Number, required: true, min: 0, default: 0 },
    monthlyVariableExpenses: { type: Number, required: true, min: 0, default: 0 },
    monthlySavingsTarget: { type: Number, required: true, min: 0, default: 0 },
    financialGoals: { type: [String], default: [] },
    financialChallenges: { type: [String], default: [] },
    onboardingCompleted: { type: Boolean, required: true, default: false },
    onboardingStep: { type: Number, required: true, min: 0, max: 7, default: 0 },
  },
  { timestamps: true },
);

financialProfileSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform(_document, result: Record<string, unknown>) {
    result.id = String(result._id);
    result.userId = String(result.userId);
    delete result._id;
    return result;
  },
});

export type FinancialProfileRecord = InferSchemaType<typeof financialProfileSchema>;

export const FinancialProfile = model<FinancialProfileRecord>('FinancialProfile', financialProfileSchema);
