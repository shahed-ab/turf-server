import { Schema, model, type Document } from "mongoose";

export const ROLES = ["PLAYER", "OWNER", "ADMIN"] as const;
export type Role = (typeof ROLES)[number];

export interface IUser extends Document {
  name: string;
  email: string;
  phone: string;
  passwordHash: string | null;
  googleId: string | null;
  role: Role;
  isBlocked: boolean;
  avatarUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: { type: String, default: "", trim: true },
    passwordHash: { type: String, default: null },
    googleId: { type: String },
    role: { type: String, enum: ROLES, default: "PLAYER" },
    isBlocked: { type: Boolean, default: false },
    avatarUrl: { type: String, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform(_doc, ret: Record<string, unknown>) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.passwordHash;
        return ret;
      },
    },
  }
);

userSchema.index(
  { googleId: 1 },
  {
    unique: true,
    partialFilterExpression: { googleId: { $type: "string" } },
  }
);

export const User = model<IUser>("User", userSchema);
