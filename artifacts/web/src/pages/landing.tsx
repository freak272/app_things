import { useEffect, useState } from "react";
import { useLocation, Link } from "wouter";
import { ShoppingBag, Store, Package, ArrowRight, Search, Loader2, PlusCircle, UserPlus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useBusiness } from "@/contexts/BusinessContext";

export default function Landing() {
  const [, navigate] = useLocation();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isAutoRedirecting, setIsAutoRedirecting] = useState(false);
  const { customerBusinesses } = useBusiness();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const bizParam = params.get("biz");
    if (bizParam) {
      setIsAutoRedirecting(true);
      fetch(`/api/b/${bizParam.toUpperCase()}/profile`)
        .then((r) => {
          if (r.ok) {
            navigate(`/customer?biz=${bizParam.toUpperCase()}`);
          } else {
            setIsAutoRedirecting(false);
          }
        })
        .catch(() => setIsAutoRedirecting(false));
    }
  }, [navigate]);

  const handleCodeSearch = async () => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) { setError("Enter a business code to continue."); return; }
    setIsSearching(true);
    setError("");
    try {
      const res = await fetch(`/api/b/${trimmed}/profile`);
      if (!res.ok) { setError("Business not found. Check the code and try again."); return; }
      navigate(`/register/customer?biz=${trimmed}`);
    } catch {
      setError("Could not connect. Please try again.");
    } finally {
      setIsSearching(false);
    }
  };

  if (isAutoRedirecting) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 min-h-screen bg-background">
      <div className="text-center mb-10 space-y-3">
        <div className="flex justify-center mb-4">
          <div className="h-16 w-16 bg-primary rounded-xl flex items-center justify-center shadow-lg">
            <Package className="h-9 w-9 text-primary-foreground" />
          </div>
        </div>
        <h1 className="text-4xl font-bold tracking-tight">HubGrub</h1>
        <p className="text-muted-foreground text-lg">The fast-food ordering platform for everyone</p>
      </div>

      <div className="w-full max-w-xl space-y-4">
        <div className="rounded-3xl border bg-card p-8 shadow-sm space-y-6">
          <div className="space-y-3">
            <div className="font-semibold text-lg">Join a business</div>
            <p className="text-sm text-muted-foreground">Scan a QR code or enter a business code to start ordering.</p>
            <div className="flex gap-2">
              <Input
                value={code}
                onChange={(e) => { setCode(e.target.value.toUpperCase()); setError(""); }}
                placeholder="Enter business code (e.g. MAIN01)"
                className="flex-1 font-mono uppercase text-sm tracking-widest"
                onKeyDown={(e) => e.key === "Enter" && handleCodeSearch()}
                maxLength={8}
              />
              <Button size="icon" onClick={handleCodeSearch} disabled={isSearching || !code.trim()} className="shrink-0">
                {isSearching ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
              </Button>
            </div>
            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link href="/register/customer">
              <div className="rounded-2xl border p-5 hover:border-primary hover:bg-muted/30 transition-all cursor-pointer group">
                <div className="flex items-center gap-2 font-semibold mb-2">
                  <UserPlus size={16} className="text-primary" />
                  <span>New customer</span>
                </div>
                <p className="text-sm text-muted-foreground">Create your customer profile and track orders.</p>
                <div className="flex items-center gap-1 mt-3 text-xs text-primary font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                  Get started <ArrowRight size={12} />
                </div>
              </div>
            </Link>

            <Link href="/register/business">
              <div className="rounded-2xl border p-5 hover:border-primary hover:bg-muted/30 transition-all cursor-pointer group">
                <div className="flex items-center gap-2 font-semibold mb-2">
                  <PlusCircle size={16} className="text-primary" />
                  <span>Register business</span>
                </div>
                <p className="text-sm text-muted-foreground">Set up your shop — get an AI logo and a unique code.</p>
                <div className="flex items-center gap-1 mt-3 text-xs text-primary font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                  Register now <ArrowRight size={12} />
                </div>
              </div>
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border bg-card/50 p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-muted flex items-center justify-center">
              <Store size={16} className="text-muted-foreground" />
            </div>
            <div>
              <div className="text-sm font-medium">Already have a business account?</div>
              <div className="text-xs text-muted-foreground">Sign in with your admin key</div>
            </div>
          </div>
          <Link href="/login/business">
            <Button variant="outline" size="sm">
              Sign in <ArrowRight size={14} className="ml-1.5" />
            </Button>
          </Link>
        </div>

        {customerBusinesses.length > 0 && (
          <div className="rounded-2xl border bg-card/50 p-5">
            <div className="text-sm font-medium mb-3 flex items-center gap-2">
              <ShoppingBag size={14} className="text-muted-foreground" /> My Shops
            </div>
            <div className="flex flex-wrap gap-2">
              {customerBusinesses.map((b) => (
                <button
                  key={b.code}
                  onClick={() => navigate(`/register/customer?biz=${b.code}`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border bg-background text-sm hover:border-primary hover:text-primary transition-colors"
                >
                  {b.emoji && <span>{b.emoji}</span>}
                  {b.name}
                </button>
              ))}
            </div>
          </div>
        )}
        <p className="text-center text-sm text-muted-foreground">
          <Link href="/pricing" className="underline hover:text-foreground font-medium">See pricing plans →</Link>
        </p>
      </div>
    </div>
  );
}
