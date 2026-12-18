import { Router } from 'express';

import { requireAuth } from '../../middleware/auth.js';
import {
  completeFinancialProfileHandler,
  getFinancialProfileHandler,
  updateFinancialProfileHandler,
} from './financialProfile.controller.js';

const router = Router();

router.use(requireAuth);
router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  res.set('Pragma', 'no-cache');
  next();
});

router.get('/', getFinancialProfileHandler);
router.put('/', updateFinancialProfileHandler);
router.post('/complete', completeFinancialProfileHandler);

export default router;
