import { Router } from "express";

const router = Router();

const PAYSTACK_BASE = "https://api.paystack.co";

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
      "Custom theme colors",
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
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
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
  if (!secretKey) {
    res.status(503).json({ error: "Payment processing not configured." });
    return;
  }

  try {
    const response = await fetch(`${PAYSTACK_BASE}/transaction/verify/${req.params.reference}`, {
      headers: { Authorization: `Bearer ${secretKey}` },
    });
    const data = await response.json() as { status: boolean; message: string; data?: { status: string; amount: number; metadata: Record<string, unknown> } };
    if (!data.status || data.data?.status !== "success") {
      res.status(400).json({ error: "Payment not completed.", status: data.data?.status });
      return;
    }
    res.json({ success: true, amount: data.data.amount, metadata: data.data.metadata });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Verification failed";
    res.status(500).json({ error: message });
  }
});

export default router;
