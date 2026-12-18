import { model, Schema, type InferSchemaType } from 'mongoose';

import { EXPENSE_CATEGORIES } from './constants.js';

const budgetSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    category: { type: String, required: true, trim: true, enum: EXPENSE_CATEGORIES },
    limit: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

budgetSchema.index({ userId: 1, category: 1 }, { unique: true });

budgetSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform(_document, result: Record<string, unknown>) {
    result.id = String(result._id);
    result.userId = String(result.userId);
    delete result._id;
    return result;
  },
});

export type BudgetRecord = InferSchemaType<typeof budgetSchema>;
export const Budget = model<BudgetRecord>('Budget', budgetSchema);
