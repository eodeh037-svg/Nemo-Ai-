import { normalizeCurrencyCode } from '../../utils/currency.js';
import { FinancialProfile } from './financialProfile.model.js';
import type { CompleteFinancialProfileInput, UpdateFinancialProfileInput } from './validation.js';

export type StoredFinancialProfile = {
  id: string;
  userId: string;
  monthlyIncome: number;
  currency: string;
  payFrequency: string;
  monthlyFixedExpenses: number;
  monthlyVariableExpenses: number;
  monthlySavingsTarget: number;
  financialGoals: string[];
  financialChallenges: string[];
  onboardingCompleted: boolean;
  onboardingStep: number;
  createdAt?: Date | string;
  updatedAt?: Date | string;
};

const serialize = (profile: InstanceType<typeof FinancialProfile>): StoredFinancialProfile =>
  profile.toJSON() as unknown as StoredFinancialProfile;

export async function getFinancialProfile(userId: string) {
  const profile = await FinancialProfile.findOne({ userId });
  return profile ? serialize(profile) : null;
}

export async function saveFinancialProfile(userId: string, input: UpdateFinancialProfileInput) {
  const $set: Record<string, unknown> = { userId, ...input };
  if (typeof input.currency === 'string') $set.currency = normalizeCurrencyCode(input.currency);

  const profile = await FinancialProfile.findOneAndUpdate(
    { userId },
    { $set },
    { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true },
  );

  if (!profile) throw new Error('Unable to save the financial profile.');
  return serialize(profile);
}

export async function completeFinancialProfile(userId: string, input: CompleteFinancialProfileInput) {
  const $set: Record<string, unknown> = {
    ...input,
    currency: normalizeCurrencyCode(input.currency),
    onboardingCompleted: true,
    onboardingStep: 7,
  };

  const profile = await FinancialProfile.findOneAndUpdate(
    { userId },
    { $set },
    { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true },
  );

  if (!profile) throw new Error('Unable to complete the financial profile.');
  return serialize(profile);
}
