import { model, Schema, type InferSchemaType } from 'mongoose';

import { TRANSACTION_CATEGORIES } from './constants.js';

const financeTransactionSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, required: true, trim: true, enum: TRANSACTION_CATEGORIES },
    amount: {
      type: Number,
      required: true,
      validate: {
        validator: (value: number) => Number.isFinite(value) && value !== 0,
        message: 'Amount must be a non-zero finite number.',
      },
    },
    date: { type: Date, required: true },
  },
  { timestamps: true }
);

financeTransactionSchema.index({ userId: 1, date: -1 });

financeTransactionSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform(_document, result: Record<string, unknown>) {
    result.id = String(result._id);
    result.userId = String(result.userId);
    delete result._id;
    return result;
  },
});

export type FinanceTransactionRecord = InferSchemaType<typeof financeTransactionSchema>;
export const FinanceTransaction = model<FinanceTransactionRecord>('FinanceTransaction', financeTransactionSchema);
