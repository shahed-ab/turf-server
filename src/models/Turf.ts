import { Schema, model, type Document, type Types } from "mongoose";

export const SPORT_TYPES = [
  "FOOTBALL_7V7",
  "FUTSAL",
  "BOX_CRICKET",
  "BADMINTON",
] as const;
export type SportType = (typeof SPORT_TYPES)[number];

export interface ITurf extends Document {
  ownerId: Types.ObjectId;
  name: string;
  sport: SportType;
  area: string;
  address: string;
  city: string;
  pricePerHour: number;
  rating: number;
  reviewCount: number;
  description: string;
  amenities: string[];
  imageUrl: string;
  openHour: number;
  closeHour: number;
  isActive: boolean;
  isFeatured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const turfSchema = new Schema<ITurf>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true },
    sport: { type: String, enum: SPORT_TYPES, required: true },
    area: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    city: { type: String, default: "Dhaka", trim: true },
    pricePerHour: { type: Number, required: true },
    rating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    description: { type: String, required: true, trim: true },
    amenities: { type: [String], default: [] },
    imageUrl: { type: String, required: true, trim: true },
    openHour: { type: Number, required: true },
    closeHour: { type: Number, required: true },
    isActive: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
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

turfSchema.index({ ownerId: 1 });
turfSchema.index({ sport: 1, area: 1 });

export const Turf = model<ITurf>("Turf", turfSchema);
