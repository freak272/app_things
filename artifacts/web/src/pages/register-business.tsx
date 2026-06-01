import { useState } from "react";
import { useLocation, Link } from "wouter";
import {
  ArrowLeft, ArrowRight, Store, Loader2, CheckCircle2,
  Eye, EyeOff, Sparkles, RefreshCw, AlertCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAdminKey } from "@/contexts/AdminKeyContext";
import { useRole } from "@/contexts/RoleContext";

type Step = "info" | "logo" | "done";

const BIZ_TYPES = [
  { value: "restaurant", label: "Restaurant", subtypes: [
    { value: "fastfood", label: "Fast Food" },
    { value: "cafe", label: "Café" },
    { value: "pizza", label: "Pizza" },
  ]},
  { value: "shop", label: "Shop", subtypes: [] },
  { value: "service", label: "Service", subtypes: [] },
];

const THEME_COLORS = [
  { value: "amber", label: "Amber", hex: "#f59e0b" },
  { value: "red", label: "Red", hex: "#ef4444" },
  { value: "blue", label: "Blue", hex: "#3b82f6" },
  { value: "green", label: "Green", hex: "#22c55e" },
  { value: "purple", label: "Purple", hex: "#a855f7" },
  { value: "orange", label: "Orange", hex: "#f97316" },
];

export default function RegisterBusiness() {
  const [, navigate] = useLocation();
  const { unlock } = useAdminKey();
  const { setRole } = useRole();

  const [step, setStep] = useState<Step>("info");
  const [error, setError] = useState("");

  const [ownerName, setOwnerName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [bizName, setBizName] = useState("");
  const [bizType, setBizType] = useState("restaurant");
  const [bizSubtype, setBizSubtype] = useState("fastfood");
  const [description, setDescription] = useState("");
  const [themeColor, setThemeColor] = useState("amber");
  const [emoji, setEmoji] = useState("🏪");
  const [adminKey, setAdminKey] = useState("");
  const [showKey, setShowKey] = useState(false);

  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [isGeneratingLogo, setIsGeneratingLogo] = useState(false);
  const [logoError, setLogoError] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<{ code: string; adminKey: string } | null>(null);

  const selectedType = BIZ_TYPES.find((t) => t.value === bizType);

  const handleGenerateLogo = async () => {
    setIsGeneratingLogo(true);
    setLogoError("");
    try {
      const res = await fetch("/api/register/generate-logo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: bizName, type: bizType, subtype: bizSubtype }),
      });
      const data = await res.json();
      if (!res.ok) { setLogoError(data.error ?? "Logo generation failed."); return; }
      setLogoUrl(data.logoUrl);
    } catch {
      setLogoError("Could not connect. Please try again.");
    } finally {
      setIsGeneratingLogo(false);
    }
  };

  const handleInfoNext = () => {
    if (!bizName.trim()) { setError("Business name is required."); return; }
    if (!adminKey.trim() || adminKey.trim().length < 4) { setError("Admin key must be at least 4 characters."); return; }
    if (!ownerEmail.trim() || !ownerEmail.includes("@")) { setError("A valid email address is required."); return; }
    setError("");
    setStep("logo");
    handleGenerateLogo();
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/register/business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminKey: adminKey.trim(),
          name: bizName.trim(),
          type: bizType,
          subtype: bizSubtype || null,
          description: description.trim() || undefined,
          themeColor,
          emoji,
          ownerName: ownerName.trim() || undefined,
          ownerEmail: ownerEmail.trim(),
          logoUrl: logoUrl ?? undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Registration failed."); return; }
      setResult({ code: data.code, adminKey: data.adminKey });
      setStep("done");
    } catch {
      setError("Could not connect. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEnterDashboard = () => {
    if (!result) return;
    unlock(result.adminKey);
    setRole("business");
    navigate("/dashboard");
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-background">
      <div className="w-full max-w-lg">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
          <ArrowLeft size={14} /> Back
        </Link>

        {step === "info" && (
          <div className="rounded-2xl border bg-card p-8 shadow-sm space-y-6">
            <div className="text-center space-y-2">
              <div className="mx-auto h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
                <Store className="h-7 w-7 text-primary" />
              </div>
              <h1 className="text-2xl font-bold">Register Your Business</h1>
              <p className="text-sm text-muted-foreground">Set up your HubGrub merchant account and get a unique business code.</p>
            </div>

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                {error}
              </div>
            )}

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Your Name <span className="text-muted-foreground font-normal">(optional)</span></Label>
                  <Input value={ownerName} onChange={(e) => setOwnerName(e.target.value)} placeholder="Jane Smith" />
                </div>
                <div className="space-y-1.5">
                  <Label>Email <span className="text-destructive">*</span></Label>
                  <Input type="email" value={ownerEmail} onChange={(e) => { setOwnerEmail(e.target.value); setError(""); }} placeholder="you@example.com" />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Business Name <span className="text-destructive">*</span></Label>
                <Input value={bizName} onChange={(e) => { setBizName(e.target.value); setError(""); }} placeholder="e.g. Mario's Pizzeria" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Business Type</Label>
                  <select
                    value={bizType}
                    onChange={(e) => { setBizType(e.target.value); setBizSubtype(""); }}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                  >
                    {BIZ_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>
                {selectedType && selectedType.subtypes.length > 0 && (
                  <div className="space-y-1.5">
                    <Label>Subtype</Label>
                    <select
                      value={bizSubtype}
                      onChange={(e) => setBizSubtype(e.target.value)}
                      className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                    >
                      <option value="">None</option>
                      {selectedType.subtypes.map((s) => (
                        <option key={s.value} value={s.value}>{s.label}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Description <span className="text-muted-foreground font-normal">(optional)</span></Label>
                <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short description of your business" />
              </div>

              <div className="space-y-1.5">
                <Label>Theme Color</Label>
                <div className="flex gap-2 flex-wrap">
                  {THEME_COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setThemeColor(c.value)}
                      title={c.label}
                      className={`w-7 h-7 rounded-full border-2 transition-transform ${themeColor === c.value ? "border-foreground scale-110" : "border-transparent"}`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Emoji Icon</Label>
                  <Input value={emoji} onChange={(e) => setEmoji(e.target.value)} placeholder="🏪" maxLength={4} className="text-xl" />
                </div>
                <div className="space-y-1.5">
                  <Label>Admin Key <span className="text-destructive">*</span></Label>
                  <div className="relative">
                    <Input
                      type={showKey ? "text" : "password"}
                      value={adminKey}
                      onChange={(e) => { setAdminKey(e.target.value); setError(""); }}
                      placeholder="Min. 4 characters"
                      className="pr-9"
                    />
                    <button type="button" onClick={() => setShowKey((v) => !v)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                      {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground">This is your secret login key — save it safely.</p>
                </div>
              </div>

              <Button className="w-full" onClick={handleInfoNext}>
                Next — Generate AI Logo <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>

            <p className="text-center text-xs text-muted-foreground">
              Already registered? <Link href="/login/business" className="underline hover:text-foreground">Sign in</Link>
            </p>
          </div>
        )}

        {step === "logo" && (
          <div className="rounded-2xl border bg-card p-8 shadow-sm space-y-6">
            <div className="text-center space-y-2">
              <div className="mx-auto h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
                <Sparkles className="h-7 w-7 text-primary" />
              </div>
              <h1 className="text-2xl font-bold">Your AI-Generated Logo</h1>
              <p className="text-sm text-muted-foreground">We've created a logo for <strong>{bizName}</strong>. Regenerate if you'd like a different style.</p>
            </div>

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                {error}
              </div>
            )}

            <div className="flex flex-col items-center gap-4">
              <div className="w-48 h-48 rounded-2xl border-2 border-dashed border-muted-foreground/30 flex items-center justify-center bg-muted/20 overflow-hidden">
                {isGeneratingLogo ? (
                  <div className="flex flex-col items-center gap-3 text-muted-foreground">
                    <Loader2 size={32} className="animate-spin" />
                    <span className="text-xs">Generating your logo…</span>
                  </div>
                ) : logoUrl ? (
                  <img src={logoUrl} alt="Business logo" className="w-full h-full object-cover rounded-2xl" />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-muted-foreground text-center px-4">
                    <Store size={32} />
                    {logoError ? <span className="text-xs text-destructive">{logoError}</span> : <span className="text-xs">No logo yet</span>}
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleGenerateLogo} disabled={isGeneratingLogo}>
                  <RefreshCw size={14} className={`mr-2 ${isGeneratingLogo ? "animate-spin" : ""}`} />
                  Regenerate
                </Button>
              </div>

              <p className="text-xs text-muted-foreground text-center">
                The logo will appear in your dashboard and customer-facing pages.
                {!logoUrl && !isGeneratingLogo && " You can continue without a logo."}
              </p>
            </div>

            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setStep("info")} disabled={isSubmitting}>
                <ArrowLeft size={14} className="mr-2" /> Back
              </Button>
              <Button className="flex-1" onClick={handleSubmit} disabled={isSubmitting || isGeneratingLogo}>
                {isSubmitting ? <><Loader2 size={14} className="mr-2 animate-spin" /> Creating…</> : <>Complete Registration <ArrowRight className="ml-2 h-4 w-4" /></>}
              </Button>
            </div>
          </div>
        )}

        {step === "done" && result && (
          <div className="rounded-2xl border bg-card p-8 shadow-sm space-y-6 text-center">
            <div className="flex flex-col items-center gap-4">
              {logoUrl ? (
                <img src={logoUrl} alt="Business logo" className="w-24 h-24 rounded-2xl object-cover shadow-md" />
              ) : (
                <div className="w-24 h-24 rounded-2xl bg-primary/10 flex items-center justify-center text-4xl">{emoji}</div>
              )}
              <CheckCircle2 size={40} className="text-green-500" />
              <div>
                <h1 className="text-2xl font-bold">Welcome to HubGrub!</h1>
                <p className="text-muted-foreground text-sm mt-1"><strong>{bizName}</strong> is now registered.</p>
              </div>
            </div>

            <div className="rounded-xl bg-muted/40 p-5 space-y-3 text-left">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground">Business Code</span>
                <code className="font-mono font-bold text-lg tracking-widest">{result.code}</code>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground">Admin Key</span>
                <code className="font-mono text-sm bg-background px-2 py-1 rounded border">{result.adminKey}</code>
              </div>
              <p className="text-xs text-muted-foreground pt-1">
                Save these! Customers find you with the Business Code, and you use the Admin Key to log in.
              </p>
            </div>

            <Button className="w-full" onClick={handleEnterDashboard}>
              Enter Your Dashboard <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
