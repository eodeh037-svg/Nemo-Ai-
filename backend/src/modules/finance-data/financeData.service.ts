import { isValidObjectId } from 'mongoose';

import { ApiError } from '../../utils/ApiError.js';
import { FinanceTransaction } from './financeTransaction.model.js';
import { SavingsGoal } from './savingsGoal.model.js';
import { Budget } from './budget.model.js';
import { Bill } from './bill.model.js';

export async function listTransactions(userId: string, page = 1, limit = 20) {
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    FinanceTransaction.find({ userId })
      .sort({ date: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    FinanceTransaction.countDocuments({ userId }),
  ]);
  return { items, total, page, limit, hasMore: total > page * limit };
}

export async function createTransaction(userId: string, name: string, category: string, amount: number, date: string) {
  const transaction = new FinanceTransaction({ name, category, amount, date, userId });
  await transaction.save();
  return transaction;
}

export async function getGoals(userId: string) {
  const goals = await SavingsGoal.find({ userId })
    .sort({ targetDate: 1 })
    .lean();
  return goals;
}

export async function createGoal(userId: string, name: string, target: number, saved: number, targetDate: string) {
  const goal = new SavingsGoal({ name, target, saved, targetDate, userId });
  await goal.save();
  return goal;
}

export async function deleteGoal(userId: string, goalId: string) {
  if (!isValidObjectId(goalId)) throw new ApiError(400, 'Invalid goal id.');
  const result = await SavingsGoal.deleteOne({ _id: goalId, userId });
  if (result.deletedCount === 0) throw new ApiError(404, 'Goal not found.');
  return { id: goalId };
}

export async function addGoalSavings(userId: string, goalId: string, amount: number) {
  if (!isValidObjectId(goalId)) throw new ApiError(400, 'Invalid goal id.');
  const validatedAmount = Math.max(0, amount);
  // Ownership is part of the query: a guessed id must never touch another user's goal.
  const goal = await SavingsGoal.findOneAndUpdate(
    { _id: goalId, userId },
    { $inc: { saved: validatedAmount } },
    { returnDocument: 'after' },
  ).lean();
  if (!goal) throw new ApiError(404, 'Goal not found.');
  return goal;
}

export async function replaceBudgets(userId: string, limits: { category: string; limit: number }[]) {
  const updates = limits.map((item) =>
    Budget.findOneAndUpdate(
      // Use type assertion to bypass Mongoose strict filtering
      { userId, category: item.category } as any,
      { limit: item.limit },
      { upsert: true, new: true, runValidators: true }
    )
  );
  return Promise.all(updates);
}

export async function listBudgets(userId: string) {
  const budgets = (await Budget.find({ userId } as any).lean()) as any[];
  // Return limit for each expense category, defaulting to 0 if not set
  const map: Record<string, number> = {};
  const expenseCategories = ['Food & dining', 'Transport', 'Bills & utilities', 'Shopping', 'Other'];
  for (const cat of expenseCategories) {
    const budget = budgets.find((b: any) => b.category === cat);
    map[cat] = budget?.limit ?? 0;
  }
  // Income has no limit in this model
  map['Income'] = 0;
  return map;
}

export async function updateBillPaid(userId: string, billId: string, paid: boolean) {
  if (!isValidObjectId(billId)) throw new ApiError(400, 'Invalid bill id.');
  const result = await Bill.findOneAndUpdate(
    { _id: billId, userId },
    { paid },
    { returnDocument: 'after' },
  ).lean();
  if (!result) {
    throw new ApiError(404, 'Bill not found.');
  }
  return result;
}
