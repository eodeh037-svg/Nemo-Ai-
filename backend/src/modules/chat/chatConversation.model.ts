import { model, Schema, type InferSchemaType } from 'mongoose';

const chatConversationSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      trim: true,
      maxlength: 120,
      default: 'New conversation',
    },
    lastMessageAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { timestamps: true },
);

chatConversationSchema.index({ userId: 1, lastMessageAt: -1 });

chatConversationSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform(_document, result: Record<string, unknown>) {
    result.id = String(result._id);
    result.userId = String(result.userId);
    delete result._id;
    return result;
  },
});

export type ChatConversationRecord = InferSchemaType<typeof chatConversationSchema>;

export const ChatConversation = model<ChatConversationRecord>(
  'ChatConversation',
  chatConversationSchema,
);
