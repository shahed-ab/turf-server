import bcrypt from "bcryptjs";
import { Router, type Request, type Response } from "express";
import { OAuth2Client } from "google-auth-library";
import { z } from "zod";
import {
  clearAuthCookie,
  setAuthCookie,
  signAuthToken,
} from "../lib/jwt";
import { requireAuth } from "../middleware/auth";
import { User } from "../models";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z.string().trim().optional().default(""),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["PLAYER", "OWNER"]).default("PLAYER"),
});

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

const googleSchema = z.object({
  idToken: z.string().min(1, "Google ID token is required"),
  role: z.enum(["PLAYER", "OWNER"]).optional().default("PLAYER"),
});

const googleClient = new OAuth2Client();

export const authRouter = Router();

authRouter.post("/register", async (req: Request, res: Response) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      message: parsed.error.issues[0]?.message ?? "Invalid input",
    });
    return;
  }

  const email = parsed.data.email.toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    res
      .status(409)
      .json({ message: "An account with this email already exists." });
    return;
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const user = await User.create({
    name: parsed.data.name,
    email,
    phone: parsed.data.phone,
    passwordHash,
    role: parsed.data.role,
  });

  const token = signAuthToken(user.id);
  setAuthCookie(res, token);
  res.status(201).json({ user });
});

authRouter.post("/login", async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      message: parsed.error.issues[0]?.message ?? "Invalid input",
    });
    return;
  }

  const email = parsed.data.email.toLowerCase();
  const user = await User.findOne({ email });
  if (!user || !user.passwordHash) {
    res.status(401).json({ message: "Invalid email or password." });
    return;
  }

  const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ message: "Invalid email or password." });
    return;
  }

  if (user.isBlocked) {
    res
      .status(403)
      .json({ message: "Your account has been blocked by an administrator." });
    return;
  }

  const token = signAuthToken(user.id);
  setAuthCookie(res, token);
  res.json({ user });
});

authRouter.post("/google", async (req: Request, res: Response) => {
  const parsed = googleSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      message: parsed.error.issues[0]?.message ?? "Invalid input",
    });
    return;
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    res.status(503).json({ message: "Google login is not configured." });
    return;
  }

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: parsed.data.idToken,
      audience: clientId,
    });
    payload = ticket.getPayload();
  } catch {
    res.status(401).json({ message: "Invalid Google token." });
    return;
  }

  if (!payload?.sub || !payload.email || !payload.email_verified) {
    res.status(401).json({ message: "Google account email is not verified." });
    return;
  }

  const email = payload.email.toLowerCase();
  let user = await User.findOne({
    $or: [{ googleId: payload.sub }, { email }],
  });

  if (user) {
    if (user.isBlocked) {
      res
        .status(403)
        .json({ message: "Your account has been blocked by an administrator." });
      return;
    }
    let changed = false;
    if (!user.googleId) {
      user.googleId = payload.sub;
      changed = true;
    }
    if (!user.avatarUrl && payload.picture) {
      user.avatarUrl = payload.picture;
      changed = true;
    }
    if (changed) {
      await user.save();
    }
  } else {
    user = await User.create({
      name: payload.name?.trim() || email.split("@")[0],
      email,
      googleId: payload.sub,
      avatarUrl: payload.picture ?? null,
      role: parsed.data.role,
    });
  }

  const token = signAuthToken(user.id);
  setAuthCookie(res, token);
  res.json({ user });
});

authRouter.post("/logout", (_req: Request, res: Response) => {
  clearAuthCookie(res);
  res.json({ message: "Logged out" });
});

authRouter.get("/me", requireAuth, (req: Request, res: Response) => {
  res.json({ user: req.user });
});
