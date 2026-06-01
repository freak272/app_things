import { useState } from "react";
import { Link, useLocation } from "wouter";
import { CheckCircle2, ArrowLeft, ArrowRight, Zap, Package, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";

type Plan = {
  id: string;
  name: string;
  price: number;
  currency: string;
  priceLabel: string;
  features: string[];
  cta: string;
};

export default function Pricing() {
  const [, navigate] = useLocation();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const { data: plans = [], isLoading } = useQuery<Plan[]>({
    queryKey: ["plans"],
    queryFn: () => fetch("/api/paystack/plans").then((r) => r.json()),
  });

  const handleProCheckout = async () => {
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/paystack/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          callbackUrl: `${window.location.origin}/web/payment/success`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Checkout failed. Please try again.");
        return;
      }
      if (data.url) window.location.href = data.url;
    } catch {
      setError("Could not connect. Please try again.");
    } finally {
      setLoading(false);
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
            Start free, upgrade when you need more. Payments processed securely via Paystack.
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
                    {plan.id === "pro"
                      ? <Zap size={20} className="text-primary" />
                      : <Package size={20} className="text-muted-foreground" />}
                    <h2 className="text-xl font-bold">{plan.name}</h2>
                  </div>
                  <div className="text-3xl font-bold">
                    {plan.price === 0 ? (
                      <span>Free</span>
                    ) : (
                      <>
                        <span>R{plan.price}</span>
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
                  <Button className="w-full" variant="outline" onClick={() => navigate("/register/business")}>
                    {plan.cta} <ArrowRight size={14} className="ml-2" />
                  </Button>
                ) : (
                  <div className="space-y-3">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => { setEmail(e.target.value); setError(""); }}
                      placeholder="Enter your email to pay"
                      className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                    {error && (
                      <div className="flex items-center gap-2 text-xs text-destructive">
                        <AlertCircle size={13} /> {error}
                      </div>
                    )}
                    <Button className="w-full" onClick={handleProCheckout} disabled={loading}>
                      {loading
                        ? <><Loader2 size={14} className="mr-2 animate-spin" /> Redirecting to Paystack…</>
                        : <>{plan.cta} <ArrowRight size={14} className="ml-2" /></>}
                    </Button>
                    <p className="text-xs text-center text-muted-foreground">
                      Secured by Paystack · ZAR · Cancel anytime
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <p className="text-center text-sm text-muted-foreground mt-10">
          Questions? <a href="mailto:hello@hubgrub.app" className="underline hover:text-foreground">Contact us</a>
        </p>
      </div>
    </div>
  );
}
