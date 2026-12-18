import { Router } from 'express';

import { requireAuth } from '../../middleware/auth.js';
import {
  deleteConversationHandler,
  getConversationHandler,
  listConversationsHandler,
  sendMessageHandler,
} from './chat.controller.js';

const router = Router();

router.use(requireAuth);
router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  res.set('Pragma', 'no-cache');
  next();
});

router.post('/', sendMessageHandler);
router.get('/conversations', listConversationsHandler);
router.get('/conversations/:id', getConversationHandler);
router.delete('/conversations/:id', deleteConversationHandler);

export default router;
