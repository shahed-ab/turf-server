import { Schema, model, type Document, type Types } from "mongoose";
import { PAYMENT_STATUSES, type PaymentStatus } from "./Payment";

export const BOOKING_STATUSES = [
  "PENDING",
  "PAID",
  "APPROVED",
  "COMPLETED",
  "CANCELLED",
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export interface IBooking extends Document {
  turfId: Types.ObjectId;
  playerId: Types.ObjectId;
  date: string;
  startHour: number;
  endHour: number;
  totalAmount: number;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  expiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const bookingSchema = new Schema<IBooking>(
  {
    turfId: { type: Schema.Types.ObjectId, ref: "Turf", required: true },
    playerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true },
    startHour: { type: Number, required: true },
    endHour: { type: Number, required: true },
    totalAmount: { type: Number, required: true },
    status: { type: String, enum: BOOKING_STATUSES, default: "PENDING" },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: "PENDING",
    },
    expiresAt: { type: Date, default: null },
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

bookingSchema.index({ turfId: 1, date: 1 });
bookingSchema.index({ playerId: 1 });
bookingSchema.index(
  { turfId: 1, date: 1, startHour: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ["PENDING", "PAID", "APPROVED", "COMPLETED"] },
    },
  }
);

export const Booking = model<IBooking>("Booking", bookingSchema);
