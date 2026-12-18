import type { Request, Response } from 'express';
import { ApiError } from '../../utils/ApiError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  listTransactions,
  createTransaction,
  getGoals,
  createGoal,
  addGoalSavings,
  replaceBudgets,
  listBudgets,
  updateBillPaid,
} from './financeData.service.js';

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
  // Safely extract params, handling Express typing
  const params = req.params as { goalId?: string };
  const body = req.body as { amount?: number; targetDate?: string; name?: string; saved?: number };
  const goalId = (params.goalId || '') as string;
  const amount = body.amount !== undefined ? Number(body.amount) : 0;
  const goal = await addGoalSavings(userId, goalId, amount);
  res.status(200).json({
    success: true,
    data: { goal },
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
  const body = req.body as {
    name: string;
    target?: number;
    saved?: number;
    targetDate: string;
  };
  const goal = await createGoal(userId, body.name, body.target ? Number(body.target) : 0, body.saved ? Number(body.saved) : 0, body.targetDate);
  res.status(201).json({
    success: true,
    data: { goal },
  });
});

export const addGoalSavingsHandler = asyncHandler(async (req: Request, res: Response) => {
  const userId = authenticatedUserId(req);
  const params = req.params as { goalId?: string };
  const goalId = (params.goalId || '') as string;
  const body = req.body as { amount?: number };
  const amount = body.amount !== undefined ? Number(body.amount) : 0;
  const goal = await addGoalSavings(userId, goalId, amount);
  res.status(200).json({
    success: true,
    data: { goal },
  });
});

export const replaceBudgetsHandler = asyncHandler(async (req: Request, res: Response) => {
  const userId = authenticatedUserId(req);
  const body = req.body as { limits: { category: string; limit: number }[] };
  const result = await replaceBudgets(userId, body.limits);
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
  const body = req.body as { paid: boolean };
  const bill = await updateBillPaid(userId, billId, body.paid);
  res.status(200).json({
    success: true,
    data: { bill },
  });
});
