import { useState } from "react";
import { useLocation, Link } from "wouter";
import { ArrowLeft, ArrowRight, ShoppingBag, AlertCircle, Phone, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { useRole } from "@/contexts/RoleContext";
import { useBusiness, type CustomerBusiness } from "@/contexts/BusinessContext";
import { useQuery } from "@tanstack/react-query";

type BizProfile = {
  name: string;
  emoji?: string;
  themeColor?: string;
  type: string | null;
  logoUrl?: string;
};

export default function RegisterCustomer() {
  const [, navigate] = useLocation();
  const { loginCustomer } = useAuth();
  const { setRole } = useRole();
  const { addCustomerBusiness } = useBusiness();

  const bizFromQuery = new URLSearchParams(window.location.search).get("biz")?.toUpperCase() ?? null;

  const { data: bizProfile } = useQuery<BizProfile>({
    queryKey: ["biz-profile-register", bizFromQuery],
    queryFn: () => fetch(`/api/b/${bizFromQuery}/profile`).then((r) => r.json()),
    enabled: !!bizFromQuery,
  });

  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [contactMethod, setContactMethod] = useState<"phone" | "email">("phone");
  const [error, setError] = useState("");

  const handleRegister = () => {
    if (!contact.trim()) {
      setError("Please enter your phone number or email.");
      return;
    }
    loginCustomer(name, contact);
    if (bizFromQuery && bizProfile) {
      const business: CustomerBusiness = {
        code: bizFromQuery,
        name: bizProfile.name,
        emoji: bizProfile.emoji ?? null,
      };
      addCustomerBusiness(business);
    }
    setRole("customer");
    if (bizFromQuery) {
      navigate(`/customer?biz=${bizFromQuery}`);
    } else {
      navigate("/customer");
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-background">
      <div className="w-full max-w-md">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
          <ArrowLeft size={14} /> Back
        </Link>

        <div className="rounded-2xl border bg-card p-8 shadow-sm space-y-6">
          <div className="text-center space-y-2">
            {bizProfile?.logoUrl ? (
              <img src={bizProfile.logoUrl} alt={bizProfile.name} className="w-14 h-14 rounded-full object-cover mx-auto shadow" />
            ) : (
              <div className="mx-auto h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
                <ShoppingBag className="h-7 w-7 text-primary" />
              </div>
            )}
            <h1 className="text-2xl font-bold">
              {bizProfile ? `Join ${bizProfile.name}` : "Create Customer Account"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {bizProfile
                ? "Enter your details to start ordering."
                : "Enter your details to create your customer profile."}
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Your Name <span className="text-muted-foreground font-normal">(optional)</span></Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Jane Smith"
                onKeyDown={(e) => e.key === "Enter" && handleRegister()}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Contact Details <span className="text-destructive">*</span></Label>
              <div className="flex gap-2">
                <Input
                  type={contactMethod === "email" ? "email" : "tel"}
                  value={contact}
                  onChange={(e) => { setContact(e.target.value); setError(""); }}
                  placeholder={contactMethod === "email" ? "name@example.com" : "+1 555 123 4567"}
                  className="flex-1"
                  onKeyDown={(e) => e.key === "Enter" && handleRegister()}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => { setContactMethod((m) => (m === "phone" ? "email" : "phone")); setContact(""); setError(""); }}
                  title={contactMethod === "phone" ? "Switch to email" : "Switch to phone"}
                >
                  {contactMethod === "phone" ? <Mail size={16} /> : <Phone size={16} />}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">Used to track your orders across visits.</p>
            </div>

            <Button className="w-full" onClick={handleRegister} disabled={!contact.trim()}>
              {bizProfile ? "Start Ordering" : "Create Account"} <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-4">
          Are you a business? <Link href="/register/business" className="underline hover:text-foreground">Register your business</Link>
        </p>
      </div>
    </div>
  );
}
