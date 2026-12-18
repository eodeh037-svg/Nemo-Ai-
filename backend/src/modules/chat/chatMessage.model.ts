import { model, Schema, type InferSchemaType } from 'mongoose';

const chatMessageSchema = new Schema(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: 'ChatConversation',
      required: true,
      index: true,
    },
    // Denormalized from the authenticated JWT so every message is independently
    // owner-scoped, even if a conversation reference is ever stale.
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ['user', 'assistant'],
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 12_000,
    },
  },
  { timestamps: true },
);

chatMessageSchema.index({ conversationId: 1, createdAt: 1 });
chatMessageSchema.index({ userId: 1, createdAt: -1 });

chatMessageSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform(_document, result: Record<string, unknown>) {
    result.id = String(result._id);
    result.conversationId = String(result.conversationId);
    result.userId = String(result.userId);
    delete result._id;
    return result;
  },
});

export type ChatMessageRecord = InferSchemaType<typeof chatMessageSchema>;

export const ChatMessage = model<ChatMessageRecord>('ChatMessage', chatMessageSchema);
