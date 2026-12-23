import { Router, type Request, type Response } from "express";
import mongoose, { type FilterQuery, type SortOrder } from "mongoose";
import { z } from "zod";
import { formatSlotLabel, isPastSlot } from "../lib/time";
import { requireAuth, requireRole } from "../middleware/auth";
import { Booking, SPORT_TYPES, Turf, type ITurf } from "../models";
import { expirePendingBookings } from "./bookings";

const createTurfSchema = z
  .object({
    name: z.string().trim().min(3, "Turf name must be at least 3 characters"),
    sport: z.enum(SPORT_TYPES),
    area: z.string().trim().min(1, "Area is required"),
    address: z.string().trim().min(1, "Address is required"),
    city: z.string().trim().optional().default("Dhaka"),
    pricePerHour: z.coerce
      .number()
      .int()
      .min(500, "Minimum rate is ৳500/hr"),
    description: z
      .string()
      .trim()
      .min(10, "Description must be at least 10 characters"),
    amenities: z.array(z.string().trim()).optional().default([]),
    imageUrl: z.string().trim().min(1, "Image URL is required"),
    openHour: z.coerce.number().int().min(0).max(23),
    closeHour: z.coerce.number().int().min(1).max(24),
  })
  .refine((data) => data.closeHour > data.openHour, {
    message: "Closing hour must be after opening hour",
    path: ["closeHour"],
  });

const updateTurfSchema = z.object({
  name: z.string().trim().min(3).optional(),
  sport: z.enum(SPORT_TYPES).optional(),
  area: z.string().trim().min(1).optional(),
  address: z.string().trim().min(1).optional(),
  city: z.string().trim().min(1).optional(),
  pricePerHour: z.coerce.number().int().min(500).optional(),
  description: z.string().trim().min(10).optional(),
  amenities: z.array(z.string().trim()).optional(),
  imageUrl: z.string().trim().min(1).optional(),
  openHour: z.coerce.number().int().min(0).max(23).optional(),
  closeHour: z.coerce.number().int().min(1).max(24).optional(),
});

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function serializeTurf(doc: ITurf) {
  const json = doc.toJSON() as Record<string, unknown>;
  const rawOwner = doc.ownerId as unknown;
  if (
    rawOwner &&
    typeof rawOwner === "object" &&
    "name" in rawOwner &&
    "_id" in rawOwner
  ) {
    const populated = rawOwner as { _id: unknown; name: string };
    return {
      ...json,
      ownerId: String(populated._id),
      ownerName: populated.name,
    };
  }
  return {
    ...json,
    ownerId: String(doc.ownerId),
    ownerName: "",
  };
}

export const turfsRouter = Router();

turfsRouter.get("/", async (req: Request, res: Response) => {
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const sport = typeof req.query.sport === "string" ? req.query.sport : "ALL";
  const area = typeof req.query.area === "string" ? req.query.area.trim() : "";
  const featured = req.query.featured === "true";
  const minPrice = req.query.minPrice ? Number(req.query.minPrice) : undefined;
  const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : undefined;
  const sort = typeof req.query.sort === "string" ? req.query.sort : "featured";
  const page = Math.max(1, Number(req.query.page ?? 1) || 1);
  const pageSize = Math.min(
    50,
    Math.max(1, Number(req.query.pageSize ?? 6) || 6)
  );

  const filter: FilterQuery<ITurf> = { isActive: true };

  if (featured) {
    filter.isFeatured = true;
  }
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: regex }, { area: regex }, { address: regex }];
  }
  if (sport !== "ALL" && SPORT_TYPES.includes(sport as (typeof SPORT_TYPES)[number])) {
    filter.sport = sport;
  }
  if (area) {
    filter.area = new RegExp(escapeRegex(area), "i");
  }
  if (minPrice !== undefined && Number.isFinite(minPrice)) {
    filter.pricePerHour = {
      ...(filter.pricePerHour as Record<string, number> | undefined),
      $gte: minPrice,
    };
  }
  if (maxPrice !== undefined && Number.isFinite(maxPrice)) {
    filter.pricePerHour = {
      ...(filter.pricePerHour as Record<string, number> | undefined),
      $lte: maxPrice,
    };
  }

  let sortOption: Record<string, SortOrder>;
  switch (sort) {
    case "price_asc":
      sortOption = { pricePerHour: 1 };
      break;
    case "price_desc":
      sortOption = { pricePerHour: -1 };
      break;
    case "rating_desc":
      sortOption = { rating: -1, createdAt: -1 };
      break;
    default:
      sortOption = { isFeatured: -1, rating: -1, createdAt: -1 };
      break;
  }

  const total = await Turf.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);

  const docs = await Turf.find(filter)
    .populate("ownerId", "name")
    .sort(sortOption)
    .skip((safePage - 1) * pageSize)
    .limit(pageSize);

  res.json({
    items: docs.map(serializeTurf),
    total,
    page: safePage,
    pageSize,
    totalPages,
  });
});

turfsRouter.get("/:id", async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.isValidObjectId(id)) {
    res.status(404).json({ message: "Turf not found" });
    return;
  }

  const turf = await Turf.findOne({ _id: id, isActive: true }).populate(
    "ownerId",
    "name"
  );
  if (!turf) {
    res.status(404).json({ message: "Turf not found" });
    return;
  }

  res.json({ turf: serializeTurf(turf) });
});

turfsRouter.get("/:id/slots", async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const date = typeof req.query.date === "string" ? req.query.date : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    res.status(400).json({ message: "Query date must be YYYY-MM-DD" });
    return;
  }
  if (!mongoose.isValidObjectId(id)) {
    res.status(404).json({ message: "Turf not found" });
    return;
  }

  const turf = await Turf.findOne({ _id: id, isActive: true });
  if (!turf) {
    res.status(404).json({ message: "Turf not found" });
    return;
  }

  await expirePendingBookings();

  const activeBookings = await Booking.find({
    turfId: turf._id,
    date,
    status: { $ne: "CANCELLED" },
  }).select("startHour");
  const takenHours = new Set(activeBookings.map((b) => b.startHour));

  const slots = [];
  for (let hour = turf.openHour; hour < turf.closeHour; hour += 1) {
    const availability = isPastSlot(date, hour)
      ? "PAST"
      : takenHours.has(hour)
        ? "BOOKED"
        : "AVAILABLE";
    slots.push({
      hour,
      label: formatSlotLabel(hour),
      availability,
      price: turf.pricePerHour,
    });
  }

  res.json({ items: slots });
});

turfsRouter.post(
  "/",
  requireAuth,
  requireRole("OWNER"),
  async (req: Request, res: Response) => {
    const parsed = createTurfSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message ?? "Invalid input",
      });
      return;
    }

    const turf = await Turf.create({
      ...parsed.data,
      ownerId: req.user!._id,
    });
    await turf.populate("ownerId", "name");

    res.status(201).json({ turf: serializeTurf(turf) });
  }
);

turfsRouter.patch(
  "/:id",
  requireAuth,
  requireRole("OWNER"),
  async (req: Request, res: Response) => {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
      res.status(404).json({ message: "Turf not found" });
      return;
    }

    const parsed = updateTurfSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message ?? "Invalid input",
      });
      return;
    }

    const turf = await Turf.findOne({ _id: id, isActive: true });
    if (!turf) {
      res.status(404).json({ message: "Turf not found" });
      return;
    }
    if (turf.ownerId.toString() !== req.user!.id) {
      res.status(403).json({ message: "You can only edit your own turfs" });
      return;
    }

    const nextOpen = parsed.data.openHour ?? turf.openHour;
    const nextClose = parsed.data.closeHour ?? turf.closeHour;
    if (nextClose <= nextOpen) {
      res
        .status(400)
        .json({ message: "Closing hour must be after opening hour" });
      return;
    }

    Object.assign(turf, parsed.data);
    await turf.save();
    await turf.populate("ownerId", "name");

    res.json({ turf: serializeTurf(turf) });
  }
);

turfsRouter.delete(
  "/:id",
  requireAuth,
  requireRole("OWNER"),
  async (req: Request, res: Response) => {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
      res.status(404).json({ message: "Turf not found" });
      return;
    }

    const turf = await Turf.findOne({ _id: id, isActive: true });
    if (!turf) {
      res.status(404).json({ message: "Turf not found" });
      return;
    }
    if (turf.ownerId.toString() !== req.user!.id) {
      res.status(403).json({ message: "You can only delete your own turfs" });
      return;
    }

    turf.isActive = false;
    await turf.save();
    res.json({ message: "Turf removed" });
  }
);
