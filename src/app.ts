import cookieParser from "cookie-parser";
import cors from "cors";
import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { adminRouter } from "./routes/admin";
import { authRouter } from "./routes/auth";
import { bookingsRouter } from "./routes/bookings";
import { ownerRouter } from "./routes/owner";
import { paymentsRouter } from "./routes/payments";
import { reviewsRouter } from "./routes/reviews";
import { statsRouter } from "./routes/stats";
import { turfsRouter } from "./routes/turfs";

export const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL ?? "http://localhost:3000",
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ ok: true, service: "turf-server" });
});

app.use("/api/auth", authRouter);
app.use("/api/turfs", turfsRouter);
app.use("/api/owner", ownerRouter);
app.use("/api/bookings", bookingsRouter);
app.use("/api/payments", paymentsRouter);
app.use("/api/reviews", reviewsRouter);
app.use("/api/stats", statsRouter);
app.use("/api/admin", adminRouter);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ message: "Route not found" });
});

app.use(
  (err: Error, _req: Request, res: Response, _next: NextFunction) => {
    void _next;
    console.error(err);
    res.status(500).json({ message: "Internal server error" });
  }
);
