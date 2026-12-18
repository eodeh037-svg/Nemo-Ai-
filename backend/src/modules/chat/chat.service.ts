import { ApiError } from '../../utils/ApiError.js';
import {
  getFinancialProfile,
  type StoredFinancialProfile,
} from '../financial-profile/financialProfile.service.js';
import { ChatConversation } from './chatConversation.model.js';
import { ChatMessage } from './chatMessage.model.js';
import { askGroq, type ChatTurn } from './groq.service.js';
import { buildFinancialContext, NEMO_SYSTEM_PROMPT } from './prompt.js';
import type {
  ConversationMessagesQuery,
  ListConversationsQuery,
  SendMessageInput,
} from './validation.js';

const HISTORY_LIMIT = 20;

export type StoredChatConversation = {
  id: string;
  userId: string;
  title: string;
  lastMessageAt: Date | string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
};

export type StoredChatMessage = {
  id: string;
  conversationId: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
};

type ConversationDocument = InstanceType<typeof ChatConversation>;
type MessageDocument = InstanceType<typeof ChatMessage>;

const serializeConversation = (document: ConversationDocument): StoredChatConversation =>
  document.toJSON() as unknown as StoredChatConversation;

const serializeMessage = (document: MessageDocument): StoredChatMessage =>
  document.toJSON() as unknown as StoredChatMessage;

const titleFromMessage = (message: string): string => {
  const clean = message.replace(/\s+/g, ' ').trim();
  if (!clean) return 'New conversation';
  return clean.length > 60 ? `${clean.slice(0, 57)}...` : clean;
};

const findOwnedConversation = async (userId: string, id: string): Promise<ConversationDocument> => {
  const conversation = await ChatConversation.findOne({ _id: id, userId });
  if (!conversation) throw new ApiError(404, 'Conversation not found.');
  return conversation;
};

export async function listConversations(userId: string, query: ListConversationsQuery) {
  const conversations = await ChatConversation.find({ userId })
    .sort({ lastMessageAt: -1, _id: -1 })
    .skip((query.page - 1) * query.limit)
    .limit(query.limit + 1);

  const hasMore = conversations.length > query.limit;
  return {
    items: conversations.slice(0, query.limit).map(serializeConversation),
    page: query.page,
    limit: query.limit,
    hasMore,
  };
}

export async function getConversation(
  userId: string,
  id: string,
  query: ConversationMessagesQuery,
) {
  const conversation = await findOwnedConversation(userId, id);

  const filter: Record<string, unknown> = {
    conversationId: conversation._id,
    userId,
  };
  if (query.before) filter.createdAt = { $lt: new Date(query.before) };

  const messages = await ChatMessage.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .limit(query.limit + 1);

  const hasMore = messages.length > query.limit;
  return {
    conversation: serializeConversation(conversation),
    messages: messages.slice(0, query.limit).reverse().map(serializeMessage),
    hasMore,
  };
}

export async function deleteConversation(userId: string, id: string) {
  const conversation = await findOwnedConversation(userId, id);

  await ChatMessage.deleteMany({ conversationId: conversation._id, userId });
  await ChatConversation.deleteOne({ _id: conversation._id, userId });
  return { id: String(conversation._id) };
}

export async function sendMessage(userId: string, input: SendMessageInput) {
  const existing = input.conversationId
    ? await findOwnedConversation(userId, input.conversationId)
    : null;

  const priorMessages = existing
    ? await ChatMessage.find({ conversationId: existing._id, userId })
        .sort({ createdAt: -1, _id: -1 })
        .limit(HISTORY_LIMIT)
    : [];

  const history: ChatTurn[] = priorMessages
    .reverse()
    .map((message) => ({
      role: message.role === 'assistant' ? 'assistant' : 'user',
      content: message.content,
    }));

  const profile: StoredFinancialProfile | null = await getFinancialProfile(userId);
  const systemPrompt = `${NEMO_SYSTEM_PROMPT}\n\n${buildFinancialContext(profile)}`;

  // The provider call happens before any writes, so a failed reply never leaves
  // a half-saved exchange in the conversation.
  const reply = await askGroq(systemPrompt, history, input.message);

  const conversation =
    existing ??
    (await ChatConversation.create({
      userId,
      title: titleFromMessage(input.message),
      lastMessageAt: new Date(),
    }));

  await ChatMessage.create({
    conversationId: conversation._id,
    userId,
    role: 'user',
    content: input.message,
  });

  const assistantMessage = await ChatMessage.create({
    conversationId: conversation._id,
    userId,
    role: 'assistant',
    content: reply,
  });

  conversation.lastMessageAt = new Date();
  if (conversation.title === 'New conversation') {
    conversation.title = titleFromMessage(input.message);
  }
  await conversation.save();

  return {
    conversation: serializeConversation(conversation),
    message: serializeMessage(assistantMessage),
  };
}
