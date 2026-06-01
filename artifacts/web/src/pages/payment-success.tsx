import { useEffect, useState } from "react";
import { useLocation, Link } from "wouter";
import { CheckCircle2, ArrowRight, Loader2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PaymentSuccess() {
  const [, navigate] = useLocation();
  const [status, setStatus] = useState<"loading" | "success" | "failed">("loading");
  const [amount, setAmount] = useState<number | null>(null);

  useEffect(() => {
    const reference = new URLSearchParams(window.location.search).get("reference") ?? new URLSearchParams(window.location.search).get("trxref");
    if (!reference) {
      setStatus("failed");
      return;
    }

    fetch(`/api/paystack/verify/${reference}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          setAmount(data.amount ? data.amount / 100 : null);
          setStatus("success");
        } else {
          setStatus("failed");
        }
      })
      .catch(() => setStatus("failed"));
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background">
      <div className="max-w-md w-full rounded-2xl border bg-card p-10 shadow-sm text-center space-y-6">
        {status === "loading" && (
          <>
            <Loader2 size={48} className="animate-spin text-muted-foreground mx-auto" />
            <h1 className="text-xl font-bold">Verifying your payment…</h1>
            <p className="text-muted-foreground text-sm">Please wait a moment.</p>
          </>
        )}

        {status === "success" && (
          <>
            <CheckCircle2 size={56} className="text-green-500 mx-auto" />
            <div>
              <h1 className="text-2xl font-bold">Payment Successful!</h1>
              {amount && <p className="text-muted-foreground text-sm mt-1">R{amount.toFixed(2)} received — HubGrub Pro is now active.</p>}
            </div>
            <div className="rounded-xl bg-muted/40 p-4 text-sm text-left space-y-1">
              <p>✅ Unlimited products unlocked</p>
              <p>✅ AI logo generation enabled</p>
              <p>✅ Advanced analytics active</p>
              <p>✅ Priority support enabled</p>
            </div>
            <Button className="w-full" onClick={() => navigate("/register/business")}>
              Set Up Your Business <ArrowRight size={14} className="ml-2" />
            </Button>
          </>
        )}

        {status === "failed" && (
          <>
            <XCircle size={56} className="text-destructive mx-auto" />
            <div>
              <h1 className="text-2xl font-bold">Payment Not Confirmed</h1>
              <p className="text-muted-foreground text-sm mt-1">We couldn't verify your payment. If you were charged, please contact us.</p>
            </div>
            <div className="flex gap-3">
              <Link href="/pricing" className="flex-1">
                <Button variant="outline" className="w-full">Try Again</Button>
              </Link>
              <Link href="/" className="flex-1">
                <Button variant="ghost" className="w-full">Go Home</Button>
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
