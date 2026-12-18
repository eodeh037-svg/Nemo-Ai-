import { model, Schema, type InferSchemaType } from 'mongoose';

const savingsGoalSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    target: { type: Number, required: true, min: 0.01 },
    saved: { type: Number, required: true, min: 0, default: 0 },
    targetDate: { type: Date, required: true },
  },
  { timestamps: true }
);

savingsGoalSchema.index({ userId: 1, targetDate: 1 });

savingsGoalSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform(_document, result: Record<string, unknown>) {
    result.id = String(result._id);
    result.userId = String(result.userId);
    delete result._id;
    return result;
  },
});

export type SavingsGoalRecord = InferSchemaType<typeof savingsGoalSchema>;
export const SavingsGoal = model<SavingsGoalRecord>('SavingsGoal', savingsGoalSchema);
