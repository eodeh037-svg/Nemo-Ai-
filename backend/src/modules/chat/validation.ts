import { z } from 'zod';

import { ApiError } from '../../utils/ApiError.js';

const objectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid conversation id.');

export const sendMessageSchema = z
  .object({
    conversationId: objectId.optional(),
    message: z
      .string()
      .trim()
      .min(1, 'Enter a message.')
      .max(4_000, 'Messages must be 4000 characters or fewer.'),
  })
  .strict();

export const listConversationsQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(100).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .strict();

export const conversationParamsSchema = z
  .object({ id: objectId })
  .strict();

export const conversationMessagesQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    before: z.string().datetime('before must be an ISO 8601 timestamp.').optional(),
  })
  .strict();

const parse = <T>(schema: z.ZodType<T>, value: unknown): T => {
  const result = schema.safeParse(value);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    throw new ApiError(400, firstIssue?.message ?? 'Invalid request.');
  }
  return result.data;
};

export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type ListConversationsQuery = z.infer<typeof listConversationsQuerySchema>;
export type ConversationParams = z.infer<typeof conversationParamsSchema>;
export type ConversationMessagesQuery = z.infer<typeof conversationMessagesQuerySchema>;

export const parseSendMessageInput = (value: unknown): SendMessageInput =>
  parse(sendMessageSchema, value);

export const parseListConversationsQuery = (value: unknown): ListConversationsQuery =>
  parse(listConversationsQuerySchema, value);

export const parseConversationParams = (value: unknown): ConversationParams =>
  parse(conversationParamsSchema, value);

export const parseConversationMessagesQuery = (value: unknown): ConversationMessagesQuery =>
  parse(conversationMessagesQuerySchema, value);
