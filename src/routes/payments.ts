import { Router, type Request, type Response } from "express";
import { Booking, Payment } from "../models";

function getClientUrl(): string {
  return (process.env.CLIENT_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

function getValidatorBaseUrl(): string {
  return process.env.SSLCOMMERZ_IS_LIVE === "true"
    ? "https://securepay.sslcommerz.com/validator/api/validationserverAPI.php"
    : "https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php";
}

interface ValidationResponse {
  status?: string;
  tran_id?: string;
  amount?: string | number;
  currency?: string;
  currency_type?: string;
  card_type?: string;
}

async function validateAndSettle(
  tranId: string,
  valId: string
): Promise<{ ok: boolean; bookingId?: string }> {
  const payment = await Payment.findOne({ transactionId: tranId });
  if (!payment) {
    return { ok: false };
  }

  const bookingId = payment.bookingId.toString();

  if (payment.status === "PAID" || payment.status === "REFUND_DUE") {
    return { ok: true, bookingId };
  }

  const storeId = process.env.SSLCOMMERZ_STORE_ID ?? "";
  const storePass = process.env.SSLCOMMERZ_STORE_PASS ?? "";
  if (!storeId || !storePass) {
    return { ok: false, bookingId };
  }

  const params = new URLSearchParams({
    val_id: valId,
    store_id: storeId,
    store_passwd: storePass,
    format: "json",
  });

  const response = await fetch(`${getValidatorBaseUrl()}?${params.toString()}`);
  if (!response.ok) {
    return { ok: false, bookingId };
  }

  const data = (await response.json()) as ValidationResponse;
  const validStatus = data.status === "VALID" || data.status === "VALIDATED";
  const currency = data.currency_type ?? data.currency;
  const amountMatches = Math.abs(Number(data.amount) - payment.amount) < 0.01;

  if (
    !validStatus ||
    data.tran_id !== payment.transactionId ||
    !amountMatches ||
    currency !== "BDT"
  ) {
    return { ok: false, bookingId };
  }

  const booking = await Booking.findById(payment.bookingId);
  if (!booking) {
    return { ok: false, bookingId };
  }

  payment.valId = valId;
  payment.paidAt = new Date();
  if (data.card_type) {
    payment.method = data.card_type;
  }

  if (booking.status === "CANCELLED") {
    payment.status = "REFUND_DUE";
    booking.paymentStatus = "REFUND_DUE";
  } else {
    payment.status = "PAID";
    booking.status = "PAID";
    booking.paymentStatus = "PAID";
    booking.expiresAt = null;
  }

  await payment.save();
  await booking.save();

  return { ok: true, bookingId };
}

export const paymentsRouter = Router();

paymentsRouter.post("/success", async (req: Request, res: Response) => {
  const tranId = String(req.body?.tran_id ?? "");
  const valId = String(req.body?.val_id ?? "");
  const clientUrl = getClientUrl();

  if (!tranId || !valId) {
    res.redirect(303, `${clientUrl}/payment/result?status=fail`);
    return;
  }

  try {
    const result = await validateAndSettle(tranId, valId);
    const query = result.bookingId
      ? `status=${result.ok ? "success" : "fail"}&bookingId=${encodeURIComponent(result.bookingId)}`
      : `status=${result.ok ? "success" : "fail"}`;
    res.redirect(303, `${clientUrl}/payment/result?${query}`);
  } catch {
    res.redirect(303, `${clientUrl}/payment/result?status=fail`);
  }
});

paymentsRouter.post("/ipn", async (req: Request, res: Response) => {
  const tranId = String(req.body?.tran_id ?? "");
  const valId = String(req.body?.val_id ?? "");

  if (!tranId || !valId) {
    res.status(400).json({ ok: false, message: "Missing tran_id or val_id" });
    return;
  }

  try {
    const result = await validateAndSettle(tranId, valId);
    if (!result.ok) {
      res.status(400).json({ ok: false });
      return;
    }
    res.json({ ok: true });
  } catch {
    res.status(500).json({ ok: false });
  }
});

paymentsRouter.post("/fail", async (req: Request, res: Response) => {
  const tranId = String(req.body?.tran_id ?? "");
  const clientUrl = getClientUrl();
  let bookingId = "";

  if (tranId) {
    const payment = await Payment.findOne({ transactionId: tranId });
    if (payment) {
      bookingId = payment.bookingId.toString();
      if (payment.status === "PENDING") {
        payment.status = "FAILED";
        await payment.save();
      }
    }
  }

  const query = bookingId
    ? `status=fail&bookingId=${encodeURIComponent(bookingId)}`
    : "status=fail";
  res.redirect(303, `${clientUrl}/payment/result?${query}`);
});

paymentsRouter.post("/cancel", async (req: Request, res: Response) => {
  const tranId = String(req.body?.tran_id ?? "");
  const clientUrl = getClientUrl();
  let bookingId = "";

  if (tranId) {
    const payment = await Payment.findOne({ transactionId: tranId });
    if (payment) {
      bookingId = payment.bookingId.toString();
      if (payment.status === "PENDING") {
        payment.status = "CANCELLED";
        await payment.save();
      }
    }
  }

  const query = bookingId
    ? `status=cancel&bookingId=${encodeURIComponent(bookingId)}`
    : "status=cancel";
  res.redirect(303, `${clientUrl}/payment/result?${query}`);
});
