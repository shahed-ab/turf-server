import { Router, type Request, type Response } from "express";
import { requireAuth } from "../middleware/auth";
import { Booking, Payment, Turf, User } from "../models";

export const statsRouter = Router();

statsRouter.get("/", requireAuth, async (req: Request, res: Response) => {
  const user = req.user!;

  if (user.role === "PLAYER") {
    const mine = await Booking.find({ playerId: user._id }).select(
      "status paymentStatus totalAmount"
    );
    res.json({
      totalBookings: mine.length,
      upcomingBookings: mine.filter(
        (b) => b.status === "PAID" || b.status === "APPROVED"
      ).length,
      completedBookings: mine.filter((b) => b.status === "COMPLETED").length,
      totalSpent: mine
        .filter((b) => b.paymentStatus === "PAID")
        .reduce((sum, b) => sum + b.totalAmount, 0),
    });
    return;
  }

  if (user.role === "OWNER") {
    const ownedTurfs = await Turf.find({
      ownerId: user._id,
      isActive: true,
    }).select("_id");
    const ownedIds = ownedTurfs.map((t) => t._id);
    const ownerBookings = await Booking.find({
      turfId: { $in: ownedIds },
    }).select("status paymentStatus totalAmount");

    res.json({
      totalTurfs: ownedTurfs.length,
      pendingRequests: ownerBookings.filter((b) => b.status === "PAID").length,
      confirmedBookings: ownerBookings.filter(
        (b) => b.status === "APPROVED" || b.status === "COMPLETED"
      ).length,
      totalRevenue: ownerBookings
        .filter((b) => b.paymentStatus === "PAID")
        .reduce((sum, b) => sum + b.totalAmount, 0),
    });
    return;
  }

  const [totalUsers, totalTurfs, totalBookings, payments] = await Promise.all([
    User.countDocuments(),
    Turf.countDocuments({ isActive: true }),
    Booking.countDocuments(),
    Payment.find({ status: { $in: ["PAID", "REFUND_DUE"] } }).select(
      "status amount"
    ),
  ]);

  res.json({
    totalUsers,
    totalTurfs,
    totalBookings,
    totalRevenue: payments
      .filter((p) => p.status === "PAID")
      .reduce((sum, p) => sum + p.amount, 0),
    refundDueAmount: payments
      .filter((p) => p.status === "REFUND_DUE")
      .reduce((sum, p) => sum + p.amount, 0),
  });
});
