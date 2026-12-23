import { Schema, model, type Document, type Types } from "mongoose";

export interface IReview extends Document {
  turfId: Types.ObjectId;
  userId: Types.ObjectId;
  rating: number;
  comment: string;
  createdAt: Date;
  updatedAt: Date;
}

const reviewSchema = new Schema<IReview>(
  {
    turfId: { type: Schema.Types.ObjectId, ref: "Turf", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    rating: { type: Number, required: true },
    comment: { type: String, required: true, trim: true },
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

reviewSchema.index({ turfId: 1 });
reviewSchema.index({ turfId: 1, userId: 1 }, { unique: true });

export const Review = model<IReview>("Review", reviewSchema);
