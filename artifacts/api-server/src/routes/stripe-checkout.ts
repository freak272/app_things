import { Router } from "express";
import Stripe from "stripe";

const router = Router();

function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  return new Stripe(key);
}

export const PLANS = {
  free: {
    id: "free",
    name: "Free",
    price: 0,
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
  pro: {
    id: "pro",
    name: "Pro",
    price: 9.99,
    priceLabel: "$9.99 / month",
    features: [
      "Everything in Free",
      "Unlimited products",
      "AI-generated logo",
      "Advanced analytics",
      "Priority support",
      "Custom theme colors",
    ],
    cta: "Start Pro",
  },
};

router.get("/stripe/plans", (_req, res) => {
  res.json(Object.values(PLANS));
});

router.post("/stripe/checkout", async (req, res) => {
  const stripe = getStripe();
  if (!stripe) {
    res.status(503).json({ error: "Payment processing not configured." });
    return;
  }

  const { plan, businessName, ownerEmail, successUrl, cancelUrl } = req.body;

  if (plan !== "pro") {
    res.status(400).json({ error: "Invalid plan." });
    return;
  }
  if (!ownerEmail) {
    res.status(400).json({ error: "Email is required." });
    return;
  }

  const priceId = process.env.STRIPE_PRO_PRICE_ID;
  if (!priceId) {
    res.status(503).json({ error: "Stripe price not configured." });
    return;
  }

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer_email: ownerEmail,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: successUrl ?? `${process.env.APP_URL ?? ""}/web/register/business?plan=pro&success=1`,
      cancel_url: cancelUrl ?? `${process.env.APP_URL ?? ""}/web/pricing`,
      metadata: { businessName: businessName ?? "", plan: "pro" },
    });
    res.json({ url: session.url });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Checkout failed";
    res.status(500).json({ error: message });
  }
});

router.post("/stripe/portal", async (req, res) => {
  const stripe = getStripe();
  if (!stripe) {
    res.status(503).json({ error: "Payment processing not configured." });
    return;
  }

  const { customerId, returnUrl } = req.body;
  if (!customerId) {
    res.status(400).json({ error: "Customer ID required." });
    return;
  }

  try {
    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl ?? `${process.env.APP_URL ?? ""}/web/dashboard`,
    });
    res.json({ url: session.url });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Portal session failed";
    res.status(500).json({ error: message });
  }
});

export default router;
