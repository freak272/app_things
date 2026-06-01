import Stripe from "stripe";

async function main() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    console.error("STRIPE_SECRET_KEY is not set");
    process.exit(1);
  }

  const stripe = new Stripe(key);

  console.log("Creating HubGrub Pro product...");
  const product = await stripe.products.create({
    name: "HubGrub Pro",
    description: "Unlimited products, AI logo, advanced analytics, priority support",
  });
  console.log("Product created:", product.id);

  const price = await stripe.prices.create({
    product: product.id,
    unit_amount: 999,
    currency: "usd",
    recurring: { interval: "month" },
    nickname: "HubGrub Pro Monthly",
  });
  console.log("Price created:", price.id);
  console.log("\nAdd this to your secrets:");
  console.log(`STRIPE_PRO_PRICE_ID=${price.id}`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
