import type { Request, Response } from 'express';
import { ApiError } from '../../utils/ApiError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  listTransactions,
  createTransaction,
  getGoals,
  createGoal,
  deleteGoal,
  addGoalSavings,
  replaceBudgets,
  listBudgets,
  updateBillPaid,
} from './financeData.service.js';
import {
  parseAddSavings,
  parseCreateGoal,
  parseCreateTransaction,
  parseReplaceBudgets,
  parseUpdateBill,
} from './validation.js';

type AuthenticatedRequest = Request & { user?: { id?: string } };

const authenticatedUserId = (req: Request): string => {
  const userId = (req as AuthenticatedRequest).user?.id;
  if (!userId) throw new ApiError(401, 'Authentication required.');
  return userId;
};

export const listTransactionsHandler = asyncHandler(async (req: Request, res: Response) => {
  const userId = authenticatedUserId(req);
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const { items, total, page: p, limit: l, hasMore } = await listTransactions(userId, page, limit);
  res.status(200).json({
    success: true,
    data: { items, total, page: p, limit: l, hasMore },
  });
});

export const createTransactionHandler = asyncHandler(async (req: Request, res: Response) => {
  const userId = authenticatedUserId(req);
  const input = parseCreateTransaction(req.body);
  const transaction = await createTransaction(
    userId,
    input.name,
    input.category,
    input.amount,
    input.date.toISOString().slice(0, 10),
  );
  res.status(201).json({
    success: true,
    data: transaction,
  });
});

export const listGoalsHandler = asyncHandler(async (req: Request, res: Response) => {
  const userId = authenticatedUserId(req);
  const goals = await getGoals(userId);
  res.status(200).json({
    success: true,
    data: { goals },
  });
});

export const createGoalHandler = asyncHandler(async (req: Request, res: Response) => {
  const userId = authenticatedUserId(req);
  const input = parseCreateGoal(req.body);
  const goal = await createGoal(
    userId,
    input.name,
    input.target,
    input.saved,
    input.targetDate.toISOString().slice(0, 10),
  );
  res.status(201).json({
    success: true,
    data: goal,
  });
});

export const deleteGoalHandler = asyncHandler(async (req: Request, res: Response) => {
  const userId = authenticatedUserId(req);
  const params = req.params as { goalId?: string };
  const goalId = (params.goalId || '') as string;
  const result = await deleteGoal(userId, goalId);
  res.status(200).json({ success: true, data: result });
});

export const addGoalSavingsHandler = asyncHandler(async (req: Request, res: Response) => {
  const userId = authenticatedUserId(req);
  const params = req.params as { goalId?: string };
  const goalId = (params.goalId || '') as string;
  const { amount } = parseAddSavings(req.body);
  const goal = await addGoalSavings(userId, goalId, amount);
  res.status(200).json({
    success: true,
    data: goal,
  });
});

export const replaceBudgetsHandler = asyncHandler(async (req: Request, res: Response) => {
  const userId = authenticatedUserId(req);
  const { limits } = parseReplaceBudgets(req.body);
  const result = await replaceBudgets(userId, limits);
  res.status(200).json({
    success: true,
    data: { limits: result },
  });
});

export const listBudgetsHandler = asyncHandler(async (req: Request, res: Response) => {
  const userId = authenticatedUserId(req);
  const budgets = await listBudgets(userId);
  res.status(200).json({
    success: true,
    data: { budgets },
  });
});

export const updateBillPaidHandler = asyncHandler(async (req: Request, res: Response) => {
  const userId = authenticatedUserId(req);
  const params = req.params as { billId?: string };
  const billId = (params.billId || '') as string;
  const { paid } = parseUpdateBill(req.body);
  const bill = await updateBillPaid(userId, billId, paid);
  res.status(200).json({
    success: true,
    data: { bill },
  });
});
