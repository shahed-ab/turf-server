import { Router, type Request, type Response } from "express";
import mongoose, { type FilterQuery } from "mongoose";
import { z } from "zod";
import { requireAuth, requireRole } from "../middleware/auth";
import { Booking, Review, Turf, type IReview } from "../models";

const createReviewSchema = z.object({
  turfId: z.string().min(1, "Turf ID is required"),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z
    .string()
    .trim()
    .min(3, "Comment must be at least 3 characters"),
});

const updateReviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5).optional(),
  comment: z.string().trim().min(3).optional(),
});

function serializeReview(doc: IReview) {
  const json = doc.toJSON() as Record<string, unknown>;
  const rawUser = doc.userId as unknown as
    | { _id?: unknown; name?: string }
    | undefined;
  const userPopulated =
    rawUser && typeof rawUser === "object" && "_id" in rawUser;

  return {
    ...json,
    turfId: String(doc.turfId),
    userId: userPopulated ? String(rawUser._id) : String(doc.userId),
    userName: userPopulated ? (rawUser.name ?? "") : "",
  };
}

async function recalculateTurfRating(turfId: mongoose.Types.ObjectId) {
  const stats = await Review.aggregate<{
    avgRating: number;
    count: number;
  }>([
    { $match: { turfId } },
    {
      $group: {
        _id: "$turfId",
        avgRating: { $avg: "$rating" },
        count: { $sum: 1 },
      },
    },
  ]);

  const rating = stats[0] ? Math.round(stats[0].avgRating * 10) / 10 : 0;
  const reviewCount = stats[0] ? stats[0].count : 0;

  await Turf.findByIdAndUpdate(turfId, { rating, reviewCount });
}

export const reviewsRouter = Router();

reviewsRouter.get("/", async (req: Request, res: Response) => {
  const turfId =
    typeof req.query.turfId === "string" ? req.query.turfId : undefined;
  const filter: FilterQuery<IReview> = {};

  if (turfId) {
    if (!mongoose.isValidObjectId(turfId)) {
      res.json({ items: [] });
      return;
    }
    filter.turfId = turfId;
  }

  const docs = await Review.find(filter)
    .populate("userId", "name")
    .sort({ createdAt: -1 });

  res.json({ items: docs.map(serializeReview) });
});

reviewsRouter.post(
  "/",
  requireAuth,
  requireRole("PLAYER"),
  async (req: Request, res: Response) => {
    const parsed = createReviewSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message ?? "Invalid input",
      });
      return;
    }

    const { turfId, rating, comment } = parsed.data;
    if (!mongoose.isValidObjectId(turfId)) {
      res.status(404).json({ message: "Turf not found" });
      return;
    }

    const turf = await Turf.findOne({ _id: turfId, isActive: true });
    if (!turf) {
      res.status(404).json({ message: "Turf not found" });
      return;
    }

    const completedBooking = await Booking.findOne({
      turfId: turf._id,
      playerId: req.user!._id,
      status: "COMPLETED",
    });
    if (!completedBooking) {
      res.status(403).json({
        message: "You can review a turf after completing a booking.",
      });
      return;
    }

    try {
      const review = await Review.create({
        turfId: turf._id,
        userId: req.user!._id,
        rating,
        comment,
      });

      await recalculateTurfRating(turf._id as mongoose.Types.ObjectId);
      await review.populate("userId", "name");

      res.status(201).json({ review: serializeReview(review) });
    } catch (err) {
      if (
        typeof err === "object" &&
        err !== null &&
        "code" in err &&
        (err as { code: number }).code === 11000
      ) {
        res
          .status(409)
          .json({ message: "You have already reviewed this turf." });
        return;
      }
      throw err;
    }
  }
);

reviewsRouter.patch(
  "/:id",
  requireAuth,
  requireRole("PLAYER"),
  async (req: Request, res: Response) => {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
      res.status(404).json({ message: "Review not found" });
      return;
    }

    const parsed = updateReviewSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message ?? "Invalid input",
      });
      return;
    }

    const review = await Review.findById(id);
    if (!review) {
      res.status(404).json({ message: "Review not found" });
      return;
    }
    if (review.userId.toString() !== req.user!.id) {
      res.status(403).json({ message: "Forbidden" });
      return;
    }

    if (parsed.data.rating !== undefined) {
      review.rating = parsed.data.rating;
    }
    if (parsed.data.comment !== undefined) {
      review.comment = parsed.data.comment;
    }

    await review.save();
    await recalculateTurfRating(review.turfId);
    await review.populate("userId", "name");

    res.json({ review: serializeReview(review) });
  }
);

reviewsRouter.delete(
  "/:id",
  requireAuth,
  requireRole("PLAYER"),
  async (req: Request, res: Response) => {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
      res.status(404).json({ message: "Review not found" });
      return;
    }

    const review = await Review.findById(id);
    if (!review) {
      res.status(404).json({ message: "Review not found" });
      return;
    }
    if (review.userId.toString() !== req.user!.id) {
      res.status(403).json({ message: "Forbidden" });
      return;
    }

    const turfId = review.turfId;
    await review.deleteOne();
    await recalculateTurfRating(turfId);

    res.json({ message: "Review deleted" });
  }
);
