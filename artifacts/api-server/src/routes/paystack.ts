import { Router } from "express";
import crypto from "crypto";
import * as db from "../lib/dbStore";
import { broadcastToBusinessClients } from "./events";

const router = Router();
const PAYSTACK_BASE = "https://api.paystack.co";
const PLATFORM_COMMISSION_PERCENT = 2.5;

function getSecretKey(): string | null {
  return process.env.PAYSTACK_SECRET_KEY ?? null;
}

export const PLANS = [
  {
    id: "free",
    name: "Free",
    price: 0,
    currency: "ZAR",
    priceLabel: "Free forever",
    features: [
      "1 business location",
      "Up to 20 products",
      "Basic order tracking",
      "QR code for customers",
      "Customer ordering app",
    ],
    cta: "Get Started Free",
  },
  {
    id: "pro",
    name: "Pro",
    price: 99,
    currency: "ZAR",
    priceLabel: "R99 / month",
    features: [
      "Everything in Free",
      "Unlimited products",
      "AI-generated logo",
      "Advanced analytics",
      "Priority support",
      "Split payouts (Paystack)",
    ],
    cta: "Start Pro — R99/month",
  },
];

router.get("/paystack/plans", (_req, res) => {
  res.json(PLANS);
});

router.post("/paystack/checkout", async (req, res) => {
  const secretKey = getSecretKey();
  if (!secretKey) {
    res.status(503).json({ error: "Payment processing is not configured yet." });
    return;
  }

  const { email, businessName, callbackUrl } = req.body;
  if (!email || !email.includes("@")) {
    res.status(400).json({ error: "A valid email is required." });
    return;
  }

  try {
    const response = await fetch(`${PAYSTACK_BASE}/transaction/initialize`, {
      method: "POST",
      headers: { Authorization: `Bearer ${secretKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        amount: 9900,
        currency: "ZAR",
        callback_url: callbackUrl ?? `${process.env.APP_URL ?? ""}/web/payment/success`,
        metadata: {
          businessName: businessName ?? "",
          plan: "pro",
          custom_fields: [
            { display_name: "Business Name", variable_name: "business_name", value: businessName ?? "" },
            { display_name: "Plan", variable_name: "plan", value: "Pro" },
          ],
        },
      }),
    });

    const data = await response.json() as { status: boolean; message: string; data?: { authorization_url: string; reference: string } };
    if (!data.status) {
      res.status(400).json({ error: data.message ?? "Checkout initialization failed." });
      return;
    }
    res.json({ url: data.data!.authorization_url, reference: data.data!.reference });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Checkout failed";
    req.log?.error({ err }, "Paystack checkout error");
    res.status(500).json({ error: message });
  }
});

router.get("/paystack/verify/:reference", async (req, res) => {
  const secretKey = getSecretKey();
  if (!secretKey) { res.status(503).json({ error: "Payment processing not configured." }); return; }

  try {
    const response = await fetch(`${PAYSTACK_BASE}/transaction/verify/${req.params["reference"]}`, {
      headers: { Authorization: `Bearer ${secretKey}` },
    });
    const data = await response.json() as { status: boolean; message: string; data?: { status: string; amount: number; metadata: Record<string, unknown> } };
    if (!data.status || data.data?.status !== "success") {
      res.status(400).json({ error: "Payment not completed.", status: data.data?.status });
      return;
    }
    res.json({ success: true, amount: data.data.amount, metadata: data.data.metadata });
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Verification failed" });
  }
});

router.post("/paystack/subaccount-setup", async (req, res) => {
  const secretKey = getSecretKey();
  if (!secretKey) { res.status(503).json({ error: "Payment processing not configured." }); return; }

  const { businessCode, adminKey, businessName, settlementBank, accountNumber } = req.body;

  if (!businessCode || !adminKey) { res.status(400).json({ error: "businessCode and adminKey are required." }); return; }
  if (!settlementBank || typeof settlementBank !== "string") { res.status(400).json({ error: "settlementBank (bank code) is required." }); return; }
  if (!accountNumber || typeof accountNumber !== "string" || accountNumber.length < 8) { res.status(400).json({ error: "A valid accountNumber is required." }); return; }

  const biz = await db.getBusiness(businessCode);
  if (!biz) { res.status(404).json({ error: "Business not found." }); return; }
  if (biz.adminKey !== adminKey) { res.status(403).json({ error: "Unauthorized." }); return; }

  try {
    const response = await fetch(`${PAYSTACK_BASE}/subaccount`, {
      method: "POST",
      headers: { Authorization: `Bearer ${secretKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        business_name: businessName ?? biz.profile.name,
        settlement_bank: settlementBank,
        account_number: accountNumber,
        percentage_charge: PLATFORM_COMMISSION_PERCENT,
        description: `HubGrub merchant account for ${biz.profile.name}`,
      }),
    });

    const data = await response.json() as {
      status: boolean;
      message: string;
      data?: { subaccount_code: string; business_name: string; account_number: string; settlement_bank: string };
    };

    if (!data.status || !data.data?.subaccount_code) {
      res.status(400).json({ error: data.message ?? "Subaccount creation failed." });
      return;
    }

    await db.updateBusinessSubaccount(
      businessCode,
      data.data.subaccount_code,
      settlementBank,
      accountNumber,
    );

    res.json({
      success: true,
      subaccountCode: data.data.subaccount_code,
      businessName: data.data.business_name,
      bank: data.data.settlement_bank,
      account: data.data.account_number,
    });
  } catch (err: unknown) {
    req.log?.error({ err }, "Paystack subaccount setup error");
    res.status(500).json({ error: err instanceof Error ? err.message : "Subaccount setup failed." });
  }
});

router.get("/paystack/banks", async (_req, res) => {
  const secretKey = getSecretKey();
  if (!secretKey) { res.json([]); return; }
  try {
    const response = await fetch(`${PAYSTACK_BASE}/bank?currency=ZAR&country=south africa&per_page=100`, {
      headers: { Authorization: `Bearer ${secretKey}` },
    });
    const data = await response.json() as { status: boolean; data?: Array<{ name: string; code: string }> };
    res.json(data.data ?? []);
  } catch {
    res.json([]);
  }
});

router.post("/b/:code/checkout-order", async (req, res) => {
  const secretKey = getSecretKey();
  if (!secretKey) { res.status(503).json({ error: "Payment processing not configured." }); return; }

  const { code } = req.params;
  const { customerName, email, phone, items, callbackUrl } = req.body;

  if (!email || !email.includes("@")) { res.status(400).json({ error: "A valid customer email is required for payment." }); return; }
  if (!Array.isArray(items) || items.length === 0) { res.status(400).json({ error: "No items in order." }); return; }

  const biz = await db.getBusiness(code as string);
  if (!biz) { res.status(404).json({ error: "Business not found." }); return; }

  const result = await db.bizCreateOrder(code as string, {
    customer: customerName ?? email,
    phone,
    items,
    paymentStatus: "pending",
  });
  if (result.error) { res.status(400).json({ error: result.error }); return; }

  const amountKobo = Math.round(result.order.total * 100);

  try {
    const txBody: Record<string, unknown> = {
      email,
      amount: amountKobo,
      currency: "ZAR",
      reference: result.order.id,
      callback_url: callbackUrl ?? `${process.env.APP_URL ?? ""}/web/payment/success`,
      metadata: {
        orderId: result.order.id,
        businessCode: code,
        customerName: customerName ?? email,
        custom_fields: [
          { display_name: "Business", variable_name: "business_code", value: code },
          { display_name: "Order", variable_name: "order_id", value: result.order.id },
        ],
      },
    };

    if (biz.profile.paystackSubaccountCode) {
      txBody.subaccount = biz.profile.paystackSubaccountCode;
      txBody.bearer = "subaccount";
    }

    const response = await fetch(`${PAYSTACK_BASE}/transaction/initialize`, {
      method: "POST",
      headers: { Authorization: `Bearer ${secretKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(txBody),
    });

    const data = await response.json() as { status: boolean; message: string; data?: { authorization_url: string; reference: string } };
    if (!data.status) {
      res.status(400).json({ error: data.message ?? "Checkout failed." });
      return;
    }

    await db.setOrderPaystackReference(result.order.id, data.data!.reference);

    res.json({
      orderId: result.order.id,
      reference: data.data!.reference,
      url: data.data!.authorization_url,
      total: result.order.total,
    });
  } catch (err: unknown) {
    req.log?.error({ err }, "Order checkout error");
    res.status(500).json({ error: err instanceof Error ? err.message : "Checkout failed." });
  }
});

router.post("/paystack/webhook", async (req, res) => {
  const secretKey = getSecretKey();
  if (!secretKey) { res.status(400).json({ error: "Webhook not configured." }); return; }

  const signature = req.headers["x-paystack-signature"] as string | undefined;
  if (!signature) { res.status(400).json({ error: "Missing signature." }); return; }

  const rawBody = JSON.stringify(req.body);
  const expectedHash = crypto.createHmac("sha512", secretKey).update(rawBody).digest("hex");
  if (expectedHash !== signature) {
    req.log?.warn("Paystack webhook signature mismatch");
    res.status(401).json({ error: "Invalid signature." });
    return;
  }

  const event = req.body as {
    event: string;
    data: {
      reference: string;
      amount: number;
      status: string;
      metadata?: { businessCode?: string; orderId?: string };
      subaccount?: { subaccount_code: string };
    };
  };

  if (event.event !== "charge.success") {
    res.json({ received: true });
    return;
  }

  const reference = event.data.reference;
  const businessCode = event.data.metadata?.businessCode;

  if (!businessCode) {
    res.json({ received: true });
    return;
  }

  const order = await db.getOrderByReference(reference, businessCode);
  if (!order) {
    req.log?.warn({ reference, businessCode }, "Webhook: order not found for reference");
    res.json({ received: true });
    return;
  }

  const expectedAmount = Math.round(order.total * 100);
  if (Math.abs(event.data.amount - expectedAmount) > 1) {
    req.log?.error({ reference, expected: expectedAmount, got: event.data.amount }, "Webhook: amount mismatch — possible tamper");
    res.status(200).json({ received: true, warning: "amount_mismatch" });
    return;
  }

  const updated = await db.markOrderPaid(order.id, businessCode);
  if (updated) {
    broadcastToBusinessClients(businessCode, "order:paid", {
      orderId: updated.id,
      customer: updated.customer,
      total: updated.total,
      items: updated.items,
      paymentStatus: updated.paymentStatus,
    });
  }

  res.json({ received: true });
});

export default router;
