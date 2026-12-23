import { Schema, model, type Document, type Types } from "mongoose";

export const PAYMENT_STATUSES = [
  "PENDING",
  "PAID",
  "FAILED",
  "CANCELLED",
  "REFUND_DUE",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export interface IPayment extends Document {
  bookingId: Types.ObjectId;
  userId: Types.ObjectId;
  transactionId: string;
  amount: number;
  method: string;
  status: PaymentStatus;
  valId: string | null;
  paidAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: "Booking", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    transactionId: { type: String, required: true, unique: true },
    amount: { type: Number, required: true },
    method: { type: String, default: "SSLCommerz" },
    status: { type: String, enum: PAYMENT_STATUSES, default: "PENDING" },
    valId: { type: String, default: null },
    paidAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform(_doc, ret: Record<string, unknown>) {
        ret.id = String(ret._id);
        delete ret._id;
        return ret;
      },
    },
  }
);

paymentSchema.index({ bookingId: 1 });
paymentSchema.index({ userId: 1 });

export const Payment = model<IPayment>("Payment", paymentSchema);
