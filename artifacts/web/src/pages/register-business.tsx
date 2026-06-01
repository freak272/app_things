import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import {
  ArrowLeft, ArrowRight, Store, Loader2, CheckCircle2,
  Eye, EyeOff, Sparkles, RefreshCw, AlertCircle, Copy, Check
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
  { value: "amber",  label: "Amber",  hex: "#f59e0b" },
  { value: "red",    label: "Red",    hex: "#ef4444" },
  { value: "blue",   label: "Blue",   hex: "#3b82f6" },
  { value: "green",  label: "Green",  hex: "#22c55e" },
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
  const [logoSource, setLogoSource] = useState<"svg" | "ai" | null>(null);
  const [isGeneratingLogo, setIsGeneratingLogo] = useState(false);
  const [isUpgradingLogo, setIsUpgradingLogo] = useState(false);
  const [logoError, setLogoError] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<{ code: string; adminKey: string } | null>(null);
  const [copied, setCopied] = useState<"code" | "key" | null>(null);

  const selectedType = BIZ_TYPES.find((t) => t.value === bizType);

  const fetchLogo = async (useAI: boolean) => {
    if (useAI) setIsUpgradingLogo(true);
    else setIsGeneratingLogo(true);
    setLogoError("");
    try {
      const res = await fetch("/api/register/generate-logo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: bizName, type: bizType, subtype: bizSubtype, themeColor, useAI }),
      });
      const data = await res.json();
      if (!res.ok) { setLogoError(data.error ?? "Logo generation failed."); return; }
      setLogoUrl(data.logoUrl);
      setLogoSource(data.source);
    } catch {
      setLogoError("Could not connect. Please try again.");
    } finally {
      setIsGeneratingLogo(false);
      setIsUpgradingLogo(false);
    }
  };

  const handleInfoNext = () => {
    if (!bizName.trim()) { setError("Business name is required."); return; }
    if (!adminKey.trim() || adminKey.trim().length < 4) { setError("Admin key must be at least 4 characters."); return; }
    if (!ownerEmail.trim() || !ownerEmail.includes("@")) { setError("A valid email address is required."); return; }
    setError("");
    setStep("logo");
    fetchLogo(false);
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

  const handleCopy = (text: string, type: "code" | "key") => {
    navigator.clipboard.writeText(text);
    setCopied(type);
    setTimeout(() => setCopied(null), 2000);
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

        {/* Step indicator */}
        <div className="flex items-center gap-2 mb-6">
          {(["info", "logo", "done"] as Step[]).map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                step === s ? "bg-primary text-primary-foreground" :
                (["info", "logo", "done"].indexOf(step) > i) ? "bg-green-500 text-white" : "bg-muted text-muted-foreground"
              }`}>
                {(["info", "logo", "done"].indexOf(step) > i) ? <Check size={12} /> : i + 1}
              </div>
              <span className={`text-xs hidden sm:block ${step === s ? "font-medium" : "text-muted-foreground"}`}>
                {s === "info" ? "Details" : s === "logo" ? "Logo" : "Done"}
              </span>
              {i < 2 && <div className="flex-1 h-px bg-border w-6" />}
            </div>
          ))}
        </div>

        {/* ── Step 1: Business Info ── */}
        {step === "info" && (
          <div className="rounded-2xl border bg-card p-8 shadow-sm space-y-5">
            <div className="text-center space-y-1">
              <div className="mx-auto h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-3">
                <Store className="h-6 w-6 text-primary" />
              </div>
              <h1 className="text-2xl font-bold">Register Your Business</h1>
              <p className="text-sm text-muted-foreground">Set up your HubGrub merchant account.</p>
            </div>

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                <AlertCircle size={16} className="mt-0.5 shrink-0" /> {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Your Name <span className="text-muted-foreground font-normal text-xs">(optional)</span></Label>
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
                <select value={bizType} onChange={(e) => { setBizType(e.target.value); setBizSubtype(""); }}
                  className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring">
                  {BIZ_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              {selectedType && selectedType.subtypes.length > 0 && (
                <div className="space-y-1.5">
                  <Label>Subtype</Label>
                  <select value={bizSubtype} onChange={(e) => setBizSubtype(e.target.value)}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring">
                    <option value="">None</option>
                    {selectedType.subtypes.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Description <span className="text-muted-foreground font-normal text-xs">(optional)</span></Label>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short description of your business" />
            </div>

            <div className="space-y-2">
              <Label>Theme Color</Label>
              <div className="flex gap-2 flex-wrap">
                {THEME_COLORS.map((c) => (
                  <button key={c.value} type="button" onClick={() => setThemeColor(c.value)} title={c.label}
                    className={`w-7 h-7 rounded-full border-2 transition-transform ${themeColor === c.value ? "border-foreground scale-110" : "border-transparent"}`}
                    style={{ backgroundColor: c.hex }} />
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
                  <Input type={showKey ? "text" : "password"} value={adminKey}
                    onChange={(e) => { setAdminKey(e.target.value); setError(""); }} placeholder="Min. 4 characters" className="pr-9" />
                  <button type="button" onClick={() => setShowKey((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                <p className="text-xs text-muted-foreground">Your secret login key — save it safely.</p>
              </div>
            </div>

            <Button className="w-full" onClick={handleInfoNext}>
              Next — Choose Your Logo <ArrowRight className="ml-2 h-4 w-4" />
            </Button>

            <p className="text-center text-xs text-muted-foreground">
              Already registered? <Link href="/login/business" className="underline hover:text-foreground">Sign in</Link>
              {" · "}
              <Link href="/pricing" className="underline hover:text-foreground">View plans</Link>
            </p>
          </div>
        )}

        {/* ── Step 2: Logo ── */}
        {step === "logo" && (
          <div className="rounded-2xl border bg-card p-8 shadow-sm space-y-5">
            <div className="text-center space-y-1">
              <div className="mx-auto h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-3">
                <Sparkles className="h-6 w-6 text-primary" />
              </div>
              <h1 className="text-2xl font-bold">Your Business Logo</h1>
              <p className="text-sm text-muted-foreground">We auto-generated a logo for <strong>{bizName}</strong>.</p>
            </div>

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                <AlertCircle size={16} className="mt-0.5 shrink-0" /> {error}
              </div>
            )}

            <div className="flex flex-col items-center gap-4">
              <div className="w-40 h-40 rounded-2xl border-2 border-dashed border-muted-foreground/30 flex items-center justify-center bg-muted/10 overflow-hidden">
                {(isGeneratingLogo || isUpgradingLogo) ? (
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <Loader2 size={28} className="animate-spin" />
                    <span className="text-xs">{isUpgradingLogo ? "Generating AI logo…" : "Creating logo…"}</span>
                  </div>
                ) : logoUrl ? (
                  <img src={logoUrl} alt="Business logo" className="w-full h-full object-cover rounded-2xl" />
                ) : (
                  <div className="text-muted-foreground text-center px-4">
                    <Store size={28} />
                    {logoError && <p className="text-xs text-destructive mt-2">{logoError}</p>}
                  </div>
                )}
              </div>

              {logoSource && (
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${logoSource === "ai" ? "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300" : "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"}`}>
                  {logoSource === "ai" ? "✨ AI-generated" : "Auto-generated"}
                </span>
              )}

              <div className="flex gap-2 flex-wrap justify-center">
                <Button variant="outline" size="sm" onClick={() => fetchLogo(false)} disabled={isGeneratingLogo || isUpgradingLogo}>
                  <RefreshCw size={13} className={`mr-1.5 ${isGeneratingLogo ? "animate-spin" : ""}`} />
                  Regenerate
                </Button>
                <Button variant="outline" size="sm" onClick={() => fetchLogo(true)} disabled={isGeneratingLogo || isUpgradingLogo}
                  className="border-purple-300 text-purple-700 hover:bg-purple-50 dark:border-purple-700 dark:text-purple-300 dark:hover:bg-purple-900/20">
                  <Sparkles size={13} className={`mr-1.5 ${isUpgradingLogo ? "animate-spin" : ""}`} />
                  {isUpgradingLogo ? "Generating…" : "Try AI Logo"}
                </Button>
              </div>

              <p className="text-xs text-muted-foreground text-center">
                The AI logo requires OpenAI credits. The auto-generated logo is free and ready to use.
              </p>
            </div>

            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setStep("info")} disabled={isSubmitting}>
                <ArrowLeft size={14} className="mr-2" /> Back
              </Button>
              <Button className="flex-1" onClick={handleSubmit} disabled={isSubmitting || isGeneratingLogo || isUpgradingLogo}>
                {isSubmitting
                  ? <><Loader2 size={14} className="mr-2 animate-spin" /> Creating…</>
                  : <>Complete Registration <ArrowRight className="ml-2 h-4 w-4" /></>}
              </Button>
            </div>
          </div>
        )}

        {/* ── Step 3: Done ── */}
        {step === "done" && result && (
          <div className="rounded-2xl border bg-card p-8 shadow-sm space-y-5 text-center">
            <div className="flex flex-col items-center gap-3">
              {logoUrl ? (
                <img src={logoUrl} alt="Business logo" className="w-20 h-20 rounded-2xl object-cover shadow-md" />
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center text-3xl">{emoji}</div>
              )}
              <CheckCircle2 size={36} className="text-green-500" />
              <div>
                <h1 className="text-2xl font-bold">Welcome to HubGrub!</h1>
                <p className="text-muted-foreground text-sm mt-1"><strong>{bizName}</strong> is now registered.</p>
              </div>
            </div>

            <div className="rounded-xl bg-muted/40 p-5 space-y-3 text-left">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-muted-foreground mb-0.5">Business Code</p>
                  <code className="font-mono font-bold text-lg tracking-widest">{result.code}</code>
                </div>
                <Button variant="ghost" size="sm" onClick={() => handleCopy(result.code, "code")} className="shrink-0">
                  {copied === "code" ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
                </Button>
              </div>
              <div className="border-t" />
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-muted-foreground mb-0.5">Admin Key</p>
                  <code className="font-mono text-sm">{result.adminKey}</code>
                </div>
                <Button variant="ghost" size="sm" onClick={() => handleCopy(result.adminKey, "key")} className="shrink-0">
                  {copied === "key" ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground pt-1 border-t">
                Customers find you with the <strong>Business Code</strong>. You log in with the <strong>Admin Key</strong>. Save both now.
              </p>
            </div>

            <div className="space-y-2">
              <Button className="w-full" onClick={handleEnterDashboard}>
                Enter Your Dashboard <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Link href="/pricing">
                <Button variant="ghost" className="w-full text-muted-foreground text-sm">
                  View Pro features →
                </Button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
