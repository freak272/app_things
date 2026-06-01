import { useState } from "react";
import { useLocation, Link } from "wouter";
import { CheckCircle2, ArrowLeft, ArrowRight, Zap, Package, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";

type Plan = {
  id: string;
  name: string;
  price: number;
  priceLabel: string;
  features: string[];
  cta: string;
};

export default function Pricing() {
  const [, navigate] = useLocation();
  const [checkoutEmail, setCheckoutEmail] = useState("");
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");

  const { data: plans = [], isLoading } = useQuery<Plan[]>({
    queryKey: ["plans"],
    queryFn: () => fetch("/api/stripe/plans").then((r) => r.json()),
  });

  const handleProCheckout = async () => {
    if (!checkoutEmail.trim() || !checkoutEmail.includes("@")) {
      setCheckoutError("Please enter a valid email.");
      return;
    }
    setCheckoutLoading(true);
    setCheckoutError("");
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: "pro",
          ownerEmail: checkoutEmail.trim(),
          successUrl: `${window.location.origin}/web/register/business?plan=pro&success=1`,
          cancelUrl: `${window.location.origin}/web/pricing`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCheckoutError(data.error ?? "Checkout failed.");
        return;
      }
      if (data.url) window.location.href = data.url;
    } catch {
      setCheckoutError("Could not connect. Please try again.");
    } finally {
      setCheckoutLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-6 py-12">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8">
          <ArrowLeft size={14} /> Back
        </Link>

        <div className="text-center mb-12 space-y-3">
          <h1 className="text-4xl font-bold tracking-tight">Simple, honest pricing</h1>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Start free, upgrade when you need more. No hidden fees.
          </p>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl mx-auto">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={`rounded-2xl border p-8 space-y-6 relative ${
                  plan.id === "pro"
                    ? "border-primary shadow-lg shadow-primary/10 bg-card"
                    : "bg-card"
                }`}
              >
                {plan.id === "pro" && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="bg-primary text-primary-foreground text-xs font-semibold px-3 py-1 rounded-full">
                      Most Popular
                    </span>
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    {plan.id === "pro" ? (
                      <Zap size={20} className="text-primary" />
                    ) : (
                      <Package size={20} className="text-muted-foreground" />
                    )}
                    <h2 className="text-xl font-bold">{plan.name}</h2>
                  </div>
                  <div className="text-3xl font-bold">
                    {plan.price === 0 ? (
                      <span>Free</span>
                    ) : (
                      <>
                        <span>${plan.price}</span>
                        <span className="text-base font-normal text-muted-foreground"> / month</span>
                      </>
                    )}
                  </div>
                </div>

                <ul className="space-y-2.5">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm">
                      <CheckCircle2 size={16} className="text-green-500 mt-0.5 shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>

                {plan.id === "free" ? (
                  <Button
                    className="w-full"
                    variant="outline"
                    onClick={() => navigate("/register/business")}
                  >
                    {plan.cta} <ArrowRight size={14} className="ml-2" />
                  </Button>
                ) : (
                  <div className="space-y-3">
                    <input
                      type="email"
                      value={checkoutEmail}
                      onChange={(e) => { setCheckoutEmail(e.target.value); setCheckoutError(""); }}
                      placeholder="Your email to get started"
                      className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                    {checkoutError && (
                      <p className="text-xs text-destructive">{checkoutError}</p>
                    )}
                    <Button
                      className="w-full"
                      onClick={handleProCheckout}
                      disabled={checkoutLoading}
                    >
                      {checkoutLoading ? (
                        <><Loader2 size={14} className="mr-2 animate-spin" /> Redirecting…</>
                      ) : (
                        <>{plan.cta} <ArrowRight size={14} className="ml-2" /></>
                      )}
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <p className="text-center text-sm text-muted-foreground mt-8">
          Questions? <a href="mailto:hello@hubgrub.app" className="underline hover:text-foreground">Contact us</a>
        </p>
      </div>
    </div>
  );
}
