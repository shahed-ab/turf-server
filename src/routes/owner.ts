import { Router, type Request, type Response } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import { Turf } from "../models";
import { serializeTurf } from "./turfs";

export const ownerRouter = Router();

ownerRouter.get(
  "/turfs",
  requireAuth,
  requireRole("OWNER"),
  async (req: Request, res: Response) => {
    const docs = await Turf.find({
      ownerId: req.user!._id,
      isActive: true,
    })
      .populate("ownerId", "name")
      .sort({ createdAt: -1 });

    res.json({ items: docs.map(serializeTurf) });
  }
);
