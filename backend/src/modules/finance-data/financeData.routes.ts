import { Router } from 'express';
import {
  listTransactionsHandler,
  createTransactionHandler,
  listGoalsHandler,
  createGoalHandler,
  addGoalSavingsHandler,
  replaceBudgetsHandler,
  listBudgetsHandler,
  updateBillPaidHandler,
} from './financeData.controller.js';

const router = Router();

router.get('/transactions', listTransactionsHandler);
router.post('/transactions', createTransactionHandler);
router.get('/goals', listGoalsHandler);
router.post('/goals', createGoalHandler);
router.post('/goals/:goalId/savings', addGoalSavingsHandler);
router.post('/budgets', replaceBudgetsHandler);
router.get('/budgets', listBudgetsHandler);
router.patch('/bills/:billId/paid', updateBillPaidHandler);

export default router;
