import { model, Schema } from 'mongoose';

const billSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    amount: { type: Number, required: true, min: 0.01 },
    dueDate: { type: Date, required: true },
    paid: { type: Boolean, required: true, default: false },
  },
  { timestamps: true }
);

billSchema.index({ userId: 1, dueDate: 1 });

billSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform(_document, result: Record<string, unknown>) {
    ;(result as any).id = String(result._id);
    ;(result as any).userId = String(result.userId);
    delete result._id;
    delete result.__v;
    return result;
  },
});

export type BillRecord = {
  id: string;
  userId: string;
  name: string;
  amount: number;
  dueDate: Date;
  paid: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export const Bill = model<BillRecord>('Bill', billSchema);
