import { Router, type Request, type Response } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { requireAuth, requireRole } from "../middleware/auth";
import { Payment, User, type IPayment } from "../models";

const toggleBlockSchema = z.object({
  isBlocked: z.boolean(),
});

function serializeAdminPayment(doc: IPayment) {
  const json = doc.toJSON() as Record<string, unknown>;
  const rawUser = doc.userId as unknown as
    | { _id?: unknown; name?: string }
    | undefined;
  const rawBooking = doc.bookingId as unknown as
    | { _id?: unknown; turfId?: { name?: string } | unknown }
    | undefined;

  const userPopulated =
    rawUser && typeof rawUser === "object" && "_id" in rawUser;
  const bookingPopulated =
    rawBooking && typeof rawBooking === "object" && "_id" in rawBooking;
  const turfName =
    bookingPopulated &&
    rawBooking.turfId &&
    typeof rawBooking.turfId === "object" &&
    "name" in rawBooking.turfId
      ? String((rawBooking.turfId as { name?: string }).name ?? "")
      : "";

  return {
    ...json,
    bookingId: bookingPopulated
      ? String(rawBooking._id)
      : String(doc.bookingId),
    userId: userPopulated ? String(rawUser._id) : String(doc.userId),
    userName: userPopulated ? (rawUser.name ?? "") : "",
    turfName,
  };
}

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole("ADMIN"));

adminRouter.get("/users", async (_req: Request, res: Response) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.json({ items: users });
});

adminRouter.patch("/users/:id", async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.isValidObjectId(id)) {
    res.status(404).json({ message: "User not found" });
    return;
  }

  const parsed = toggleBlockSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "isBlocked boolean is required" });
    return;
  }

  if (id === req.user!.id) {
    res.status(400).json({ message: "You cannot block your own account" });
    return;
  }

  const user = await User.findByIdAndUpdate(
    id,
    { isBlocked: parsed.data.isBlocked },
    { new: true }
  );
  if (!user) {
    res.status(404).json({ message: "User not found" });
    return;
  }

  res.json({ user });
});

adminRouter.get("/payments", async (_req: Request, res: Response) => {
  const docs = await Payment.find()
    .populate("userId", "name")
    .populate({
      path: "bookingId",
      select: "turfId",
      populate: { path: "turfId", select: "name" },
    })
    .sort({ createdAt: -1 });

  res.json({ items: docs.map(serializeAdminPayment) });
});
