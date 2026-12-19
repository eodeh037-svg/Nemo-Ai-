import { Router } from 'express';

import { requireAuth } from '../../middleware/auth.js';
import {
  listTransactionsHandler,
  createTransactionHandler,
  listGoalsHandler,
  createGoalHandler,
  deleteGoalHandler,
  addGoalSavingsHandler,
  replaceBudgetsHandler,
  listBudgetsHandler,
  updateBillPaidHandler,
} from './financeData.controller.js';

const router = Router();

// Every handler below reads req.user; without this middleware each endpoint
// would 401 (and unauthenticated callers could otherwise reach user data).
router.use(requireAuth);
router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  res.set('Pragma', 'no-cache');
  next();
});

router.get('/transactions', listTransactionsHandler);
router.post('/transactions', createTransactionHandler);
router.get('/goals', listGoalsHandler);
router.post('/goals', createGoalHandler);
router.delete('/goals/:goalId', deleteGoalHandler);
router.post('/goals/:goalId/savings', addGoalSavingsHandler);
router.post('/budgets', replaceBudgetsHandler);
router.get('/budgets', listBudgetsHandler);
router.patch('/bills/:billId/paid', updateBillPaidHandler);

export default router;
