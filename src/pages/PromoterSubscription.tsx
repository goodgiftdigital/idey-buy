import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/use-toast";
import { ArrowLeft, Crown, CheckCircle, Sparkles } from "lucide-react";
import SEO from "@/components/SEO";

const PromoterSubscription = () => {
  const { user, promoterProfile } = useAuth();
  const navigate = useNavigate();
  const [plans, setPlans] = useState<any[]>([]);
  const [active, setActive] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState<string | null>(null);

  useEffect(() => {
    if (!user) { navigate("/auth"); return; }
    const load = async () => {
      const [{ data: p }, { data: a }] = await Promise.all([
        supabase.from("subscription_plans").select("*").eq("is_active", true).order("price_ngn"),
        supabase.from("promoter_subscriptions").select("*, subscription_plans(*)").eq("promoter_user_id", user.id).eq("status", "active").maybeSingle(),
      ]);
      setPlans(p || []);
      setActive(a);
      setLoading(false);
    };
    load();
  }, [user]);

  const subscribe = async (planId: string) => {
    if (!user) return;
    setSubscribing(planId);
    try {
      const { data, error } = await supabase.functions.invoke("paystack-subscribe-promoter", {
        body: { plan_id: planId, callback_url: `${window.location.origin}/promoter/dashboard` },
      });
      if (error || !data?.authorization_url) throw new Error(error?.message || "Failed to start subscription");
      window.location.href = data.authorization_url;
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
      setSubscribing(null);
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  if (!promoterProfile) {
    return (
      <>
        <SEO title={`Promoter Subscription – Premium Plans`} description={`Upgrade your promoter account with premium subscription plans and direct Paystack payouts.`} />
        <div className="min-h-screen flex items-center justify-center p-6 text-center">
        <div>
          <p className="font-bold mb-2">Promoter only</p>
          <Button onClick={() => navigate("/promoter/apply")}>Apply as Promoter</Button>
        </div>
      </div>
      </>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-6">
      <div className="bg-gradient-to-r from-primary to-accent text-primary-foreground px-4 py-3 flex items-center gap-3 sticky top-0 z-50">
        <button onClick={() => navigate(-1)}><ArrowLeft size={20} /></button>
        <span className="font-bold flex items-center gap-2"><Crown size={18} /> Premium Plans</span>
      </div>

      <div className="p-4 space-y-4 animate-fade-in">
        {active && (
          <Card className="p-4 bg-primary/5 border-primary/30">
            <div className="flex items-center gap-2">
              <CheckCircle className="text-primary" size={18} />
              <div>
                <p className="font-bold text-sm">{active.subscription_plans?.name} active</p>
                <p className="text-[10px] text-muted-foreground">
                  Renews / expires {new Date(active.expires_at).toLocaleDateString()}
                </p>
              </div>
            </div>
          </Card>
        )}

        <div className="text-center px-4">
          <Sparkles size={28} className="mx-auto text-accent mb-2" />
          <h2 className="font-bold text-lg">Get paid directly to your Paystack</h2>
          <p className="text-xs text-muted-foreground mt-1">
            Subscribe to receive booking payments straight into your own Paystack account instead of going through admin's wallet.
          </p>
        </div>

        {plans.length === 0 ? (
          <Card className="p-6 text-center">
            <p className="text-sm text-muted-foreground">No plans available yet. Check back soon.</p>
          </Card>
        ) : plans.map((plan) => (
          <Card key={plan.id} className="p-4 hover:shadow-lg transition-shadow animate-fade-in">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-bold text-sm">{plan.name}</p>
                <Badge variant="outline" className="text-[9px] mt-1 capitalize">{plan.interval}</Badge>
              </div>
              <p className="text-2xl font-bold text-primary">₦{Number(plan.price_ngn).toLocaleString()}</p>
            </div>
            {Array.isArray(plan.features) && plan.features.length > 0 && (
              <ul className="space-y-1 mt-3">
                {plan.features.map((f: string, i: number) => (
                  <li key={i} className="text-xs flex items-start gap-1.5">
                    <CheckCircle size={12} className="text-primary mt-0.5 shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            )}
            <Button
              className="w-full mt-3"
              onClick={() => subscribe(plan.id)}
              disabled={subscribing === plan.id || !plan.paystack_plan_code}
            >
              {!plan.paystack_plan_code ? "Coming soon" : subscribing === plan.id ? "Loading..." : "Subscribe"}
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default PromoterSubscription;
