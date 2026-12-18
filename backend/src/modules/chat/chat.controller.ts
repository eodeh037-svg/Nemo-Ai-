import type { Request, Response } from 'express';

import { ApiError } from '../../utils/ApiError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  deleteConversation,
  getConversation,
  listConversations,
  sendMessage,
} from './chat.service.js';
import {
  parseConversationMessagesQuery,
  parseConversationParams,
  parseListConversationsQuery,
  parseSendMessageInput,
} from './validation.js';

const authenticatedUserId = (req: Request): string => {
  const userId = req.user?.id;
  if (!userId) throw new ApiError(401, 'Authentication required.');
  return userId;
};

export const sendMessageHandler = asyncHandler(async (req: Request, res: Response) => {
  const input = parseSendMessageInput(req.body);
  const result = await sendMessage(authenticatedUserId(req), input);

  res.status(200).json({ success: true, data: result });
});

export const listConversationsHandler = asyncHandler(async (req: Request, res: Response) => {
  const query = parseListConversationsQuery(req.query);
  const result = await listConversations(authenticatedUserId(req), query);

  res.status(200).json({ success: true, data: result });
});

export const getConversationHandler = asyncHandler(async (req: Request, res: Response) => {
  const { id } = parseConversationParams(req.params);
  const query = parseConversationMessagesQuery(req.query);
  const result = await getConversation(authenticatedUserId(req), id, query);

  res.status(200).json({ success: true, data: result });
});

export const deleteConversationHandler = asyncHandler(async (req: Request, res: Response) => {
  const { id } = parseConversationParams(req.params);
  const result = await deleteConversation(authenticatedUserId(req), id);

  res.status(200).json({
    success: true,
    message: 'Conversation deleted.',
    data: result,
  });
});
