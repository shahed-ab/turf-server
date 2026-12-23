import { Router, type Request, type Response } from "express";
import mongoose, { type FilterQuery } from "mongoose";
import { z } from "zod";
import { formatSlotLabel, isPastSlot } from "../lib/time";
import { requireAuth, requireRole } from "../middleware/auth";
import {
  BOOKING_STATUSES,
  Booking,
  Payment,
  Turf,
  type BookingStatus,
  type IBooking,
} from "../models";

const createBookingSchema = z.object({
  turfId: z.string().min(1, "Turf ID is required"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  startHour: z.coerce.number().int().min(0).max(23),
});

const updateStatusSchema = z.object({
  status: z.enum(BOOKING_STATUSES),
});

export async function expirePendingBookings(): Promise<void> {
  await Booking.updateMany(
    {
      status: "PENDING",
      expiresAt: { $ne: null, $lte: new Date() },
    },
    {
      $set: { status: "CANCELLED", expiresAt: null },
    }
  );
}

export function serializeBooking(doc: IBooking) {
  const json = doc.toJSON() as Record<string, unknown>;
  const rawTurf = doc.turfId as unknown as
    | { _id?: unknown; name?: string; area?: string; imageUrl?: string }
    | undefined;
  const rawPlayer = doc.playerId as unknown as
    | { _id?: unknown; name?: string; email?: string }
    | undefined;

  const turfPopulated =
    rawTurf && typeof rawTurf === "object" && "_id" in rawTurf;
  const playerPopulated =
    rawPlayer && typeof rawPlayer === "object" && "_id" in rawPlayer;

  return {
    ...json,
    turfId: turfPopulated ? String(rawTurf._id) : String(doc.turfId),
    turfName: turfPopulated ? (rawTurf.name ?? "") : "",
    turfArea: turfPopulated ? (rawTurf.area ?? "") : "",
    turfImageUrl: turfPopulated ? (rawTurf.imageUrl ?? "") : "",
    playerId: playerPopulated ? String(rawPlayer._id) : String(doc.playerId),
    playerName: playerPopulated ? (rawPlayer.name ?? "") : "",
    playerEmail: playerPopulated ? (rawPlayer.email ?? "") : "",
    slotLabel: formatSlotLabel(doc.startHour),
  };
}

export const bookingsRouter = Router();

bookingsRouter.post(
  "/",
  requireAuth,
  requireRole("PLAYER"),
  async (req: Request, res: Response) => {
    const parsed = createBookingSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        message: parsed.error.issues[0]?.message ?? "Invalid input",
      });
      return;
    }

    const { turfId, date, startHour } = parsed.data;
    if (!mongoose.isValidObjectId(turfId)) {
      res.status(404).json({ message: "Turf not found" });
      return;
    }

    const turf = await Turf.findOne({ _id: turfId, isActive: true });
    if (!turf) {
      res.status(404).json({ message: "Turf not found" });
      return;
    }

    if (startHour < turf.openHour || startHour >= turf.closeHour) {
      res.status(400).json({ message: "Selected hour is outside turf hours" });
      return;
    }

    if (isPastSlot(date, startHour)) {
      res.status(400).json({ message: "Past slots cannot be booked" });
      return;
    }

    await expirePendingBookings();

    try {
      const booking = await Booking.create({
        turfId: turf._id,
        playerId: req.user!._id,
        date,
        startHour,
        endHour: startHour + 1,
        totalAmount: turf.pricePerHour,
        status: "PENDING",
        paymentStatus: "PENDING",
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      });

      await booking.populate([
        { path: "turfId", select: "name area imageUrl" },
        { path: "playerId", select: "name email" },
      ]);

      res.status(201).json({ booking: serializeBooking(booking) });
    } catch (err) {
      if (
        typeof err === "object" &&
        err !== null &&
        "code" in err &&
        (err as { code: number }).code === 11000
      ) {
        res.status(409).json({ message: "This slot is already booked." });
        return;
      }
      throw err;
    }
  }
);

bookingsRouter.get("/", requireAuth, async (req: Request, res: Response) => {
  await expirePendingBookings();

  const statusParam =
    typeof req.query.status === "string" ? req.query.status : undefined;
  const filter: FilterQuery<IBooking> = {};

  if (
    statusParam &&
    statusParam !== "ALL" &&
    BOOKING_STATUSES.includes(statusParam as BookingStatus)
  ) {
    filter.status = statusParam as BookingStatus;
  }

  if (req.user!.role === "PLAYER") {
    filter.playerId = req.user!._id;
  } else if (req.user!.role === "OWNER") {
    const ownedTurfs = await Turf.find({ ownerId: req.user!._id }).select("_id");
    filter.turfId = { $in: ownedTurfs.map((t) => t._id) };
  }

  const docs = await Booking.find(filter)
    .populate("turfId", "name area imageUrl")
    .populate("playerId", "name email")
    .sort({ createdAt: -1 });

  res.json({ items: docs.map(serializeBooking) });
});

bookingsRouter.patch(
  "/:id/status",
  requireAuth,
  async (req: Request, res: Response) => {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
      res.status(404).json({ message: "Booking not found" });
      return;
    }

    const parsed = updateStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: "Invalid booking status" });
      return;
    }

    await expirePendingBookings();

    const booking = await Booking.findById(id);
    if (!booking) {
      res.status(404).json({ message: "Booking not found" });
      return;
    }

    const nextStatus = parsed.data.status;
    const role = req.user!.role;

    if (role === "PLAYER") {
      if (booking.playerId.toString() !== req.user!.id) {
        res.status(403).json({ message: "Forbidden" });
        return;
      }
      if (
        nextStatus !== "CANCELLED" ||
        !["PENDING", "PAID", "APPROVED"].includes(booking.status)
      ) {
        res
          .status(400)
          .json({ message: "Players can only cancel active bookings" });
        return;
      }
    } else if (role === "OWNER") {
      const turf = await Turf.findById(booking.turfId);
      if (!turf || turf.ownerId.toString() !== req.user!.id) {
        res.status(403).json({ message: "Forbidden" });
        return;
      }
      const validOwnerTransition =
        (booking.status === "PAID" &&
          (nextStatus === "APPROVED" || nextStatus === "CANCELLED")) ||
        (booking.status === "APPROVED" && nextStatus === "COMPLETED");
      if (!validOwnerTransition) {
        res.status(400).json({ message: "Invalid booking status transition" });
        return;
      }
    } else {
      res.status(403).json({ message: "Forbidden" });
      return;
    }

    booking.status = nextStatus;
    if (nextStatus === "CANCELLED") {
      booking.expiresAt = null;
      if (booking.paymentStatus === "PAID") {
        booking.paymentStatus = "REFUND_DUE";
        await Payment.updateMany(
          { bookingId: booking._id, status: "PAID" },
          { $set: { status: "REFUND_DUE" } }
        );
      }
    }

    await booking.save();
    await booking.populate([
      { path: "turfId", select: "name area imageUrl" },
      { path: "playerId", select: "name email" },
    ]);

    res.json({ booking: serializeBooking(booking) });
  }
);

bookingsRouter.delete(
  "/:id",
  requireAuth,
  requireRole("PLAYER"),
  async (req: Request, res: Response) => {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
      res.status(404).json({ message: "Booking not found" });
      return;
    }

    const booking = await Booking.findById(id);
    if (!booking) {
      res.status(404).json({ message: "Booking not found" });
      return;
    }
    if (booking.playerId.toString() !== req.user!.id) {
      res.status(403).json({ message: "Forbidden" });
      return;
    }
    if (
      booking.status !== "CANCELLED" ||
      booking.paymentStatus === "PAID" ||
      booking.paymentStatus === "REFUND_DUE"
    ) {
      res
        .status(400)
        .json({ message: "Only unpaid cancelled bookings can be deleted." });
      return;
    }

    await booking.deleteOne();
    res.json({ message: "Booking deleted" });
  }
);

bookingsRouter.post(
  "/:id/pay",
  requireAuth,
  requireRole("PLAYER"),
  async (req: Request, res: Response) => {
    const id = String(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
      res.status(404).json({ message: "Booking not found" });
      return;
    }

    await expirePendingBookings();

    const booking = await Booking.findById(id);
    if (!booking) {
      res.status(404).json({ message: "Booking not found" });
      return;
    }
    if (booking.playerId.toString() !== req.user!.id) {
      res.status(403).json({ message: "Forbidden" });
      return;
    }
    if (
      booking.status !== "PENDING" ||
      (booking.expiresAt && booking.expiresAt <= new Date())
    ) {
      res
        .status(400)
        .json({ message: "Only active pending bookings can be paid" });
      return;
    }

    const storeId = process.env.SSLCOMMERZ_STORE_ID ?? "";
    const storePass = process.env.SSLCOMMERZ_STORE_PASS ?? "";
    if (!storeId || !storePass) {
      res.status(503).json({ message: "SSLCommerz is not configured" });
      return;
    }

    const turf = await Turf.findById(booking.turfId).select("name");
    const serverUrl = (
      process.env.SERVER_URL ?? `http://localhost:${process.env.PORT ?? 5000}`
    ).replace(/\/$/, "");
    const transactionId = `TXN-TB-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)
      .toUpperCase()}`;

    const payment = await Payment.create({
      bookingId: booking._id,
      userId: req.user!._id,
      transactionId,
      amount: booking.totalAmount,
      method: "SSLCommerz",
      status: "PENDING",
    });

    const gatewayUrl =
      process.env.SSLCOMMERZ_IS_LIVE === "true"
        ? "https://securepay.sslcommerz.com/gwprocess/v4/api.php"
        : "https://sandbox.sslcommerz.com/gwprocess/v4/api.php";

    const form = new URLSearchParams({
      store_id: storeId,
      store_passwd: storePass,
      total_amount: String(booking.totalAmount),
      currency: "BDT",
      tran_id: transactionId,
      success_url: `${serverUrl}/api/payments/success`,
      fail_url: `${serverUrl}/api/payments/fail`,
      cancel_url: `${serverUrl}/api/payments/cancel`,
      ipn_url: `${serverUrl}/api/payments/ipn`,
      shipping_method: "NO",
      product_name: turf?.name ?? "Turf Booking",
      product_category: "Sports",
      product_profile: "general",
      cus_name: req.user!.name,
      cus_email: req.user!.email,
      cus_add1: "Dhaka, Bangladesh",
      cus_city: "Dhaka",
      cus_country: "Bangladesh",
      cus_phone: req.user!.phone || "01700000000",
    });

    try {
      const response = await fetch(gatewayUrl, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(),
      });
      const data = (await response.json()) as {
        status?: string;
        GatewayPageURL?: string;
        failedreason?: string;
      };

      if (data.status !== "SUCCESS" || !data.GatewayPageURL) {
        payment.status = "FAILED";
        await payment.save();
        res.status(502).json({
          message: data.failedreason || "Could not initiate payment",
        });
        return;
      }

      res.json({
        GatewayPageURL: data.GatewayPageURL,
        transactionId,
      });
    } catch {
      payment.status = "FAILED";
      await payment.save();
      res.status(502).json({ message: "Payment gateway unreachable" });
    }
  }
);
