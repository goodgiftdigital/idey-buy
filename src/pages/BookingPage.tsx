import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/use-toast";
import { ArrowLeft, Users, Upload, CreditCard, CheckCircle } from "lucide-react";

const BookingPage = () => {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const { user, creditBalance, refreshCredits } = useAuth();
  const [group, setGroup] = useState<any>(null);
  const [promoter, setPromoter] = useState<any>(null);
  const [templates, setTemplates] = useState<any[]>([]);
  const [step, setStep] = useState(1);
  const [adContent, setAdContent] = useState("");
  const [commission, setCommission] = useState(10);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    if (!user) { navigate("/auth"); return; }
    if (!groupId) return;
    const load = async () => {
      const [{ data: g }, { data: t }, { data: s }] = await Promise.all([
        supabase.from("promoter_groups").select("*, promoter_profiles(*)").eq("id", groupId).single(),
        supabase.from("promotion_templates").select("*").eq("is_active", true),
        supabase.from("admin_settings").select("value").eq("key", "commission_percent").maybeSingle(),
      ]);
      setGroup(g);
      setPromoter(g?.promoter_profiles);
      setTemplates(t || []);
      setCommission(parseInt(s?.value || "10"));
      setLoading(false);
    };
    load();
  }, [groupId, user]);

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (!group) return <div className="min-h-screen flex items-center justify-center">Group not found</div>;

  const price = Number(group.price_per_post);
  const commissionAmount = Math.ceil(price * commission / 100);
  const total = price + commissionAmount;

  const handleBook = async () => {
    if (!user || !promoter) return;
    if (creditBalance < total) {
      toast({ title: "Insufficient credits", description: `You need ${total} credits. You have ${creditBalance}.`, variant: "destructive" });
      return;
    }
    if (!adContent.trim()) {
      toast({ title: "Please enter your ad content", variant: "destructive" });
      return;
    }

    setBooking(true);
    try {
      // Deduct credits
      await supabase.from("profiles").update({ credit_balance: creditBalance - total }).eq("id", user.id);
      await supabase.from("credit_transactions").insert({
        user_id: user.id, amount: -total, type: "booking", description: `Booking: ${group.group_name}`,
      });

      // Create booking
      const { error } = await supabase.from("bookings").insert({
        business_id: user.id,
        promoter_id: promoter.id,
        group_id: group.id,
        ad_content: adContent.trim(),
        amount: price,
        commission: commissionAmount,
        status: "pending",
      });
      if (error) throw error;

      // Notify promoter
      await supabase.from("notifications").insert({
        user_id: promoter.user_id,
        title: "📢 New Booking!",
        message: `You have a new promotion booking for "${group.group_name}"`,
        type: "booking",
        link: "/promoter/dashboard",
      });

      await refreshCredits();
      toast({ title: "Booking confirmed! 🎉", description: "The promoter will be notified." });
      setStep(3);
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setBooking(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-6">
      <div className="bg-gradient-to-r from-primary to-accent text-primary-foreground px-4 py-3 flex items-center gap-3 sticky top-0 z-50">
        <button onClick={() => navigate(-1)}><ArrowLeft size={20} /></button>
        <span className="font-bold">Book Promotion</span>
      </div>

      {/* Steps indicator */}
      <div className="flex items-center justify-center gap-2 py-4">
        {[1, 2, 3].map(s => (
          <div key={s} className="flex items-center gap-1">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
              step >= s ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            }`}>{s}</div>
            {s < 3 && <div className={`w-8 h-0.5 ${step > s ? "bg-primary" : "bg-muted"}`} />}
          </div>
        ))}
      </div>

      <div className="px-4 space-y-4">
        {/* Step 1: Group details */}
        {step === 1 && (
          <>
            <Card className="p-4">
              <h3 className="font-bold">{group.group_name}</h3>
              <p className="text-xs text-muted-foreground">{group.niche}</p>
              <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-0.5"><Users size={12} /> {group.members_count}</span>
                <span>👁 {group.avg_views} views</span>
                <span>💬 {group.avg_replies} replies</span>
              </div>
              {promoter && (
                <div className="mt-3 pt-3 border-t">
                  <p className="text-xs">Promoter: <span className="font-bold">{promoter.brand_name}</span></p>
                  {promoter.is_verified && <Badge className="text-[8px] mt-1 bg-primary/10 text-primary">✅ Verified</Badge>}
                </div>
              )}
            </Card>

            <Card className="p-4">
              <h4 className="font-bold text-sm mb-2">Pricing</h4>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Post price</span><span>₦{price.toLocaleString()}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Platform fee ({commission}%)</span><span>₦{commissionAmount.toLocaleString()}</span></div>
                <div className="flex justify-between font-bold border-t pt-1 mt-1"><span>Total</span><span className="text-primary">₦{total.toLocaleString()}</span></div>
              </div>
              <p className="text-[10px] text-muted-foreground mt-2">💳 Your balance: {creditBalance} credits</p>
            </Card>

            <Button className="w-full" onClick={() => setStep(2)}>Continue to Ad Content →</Button>
          </>
        )}

        {/* Step 2: Ad content */}
        {step === 2 && (
          <>
            <Card className="p-4 space-y-3">
              <h3 className="font-bold text-sm">Your Ad Content</h3>
              <Textarea
                placeholder="Write your promotion message here..."
                value={adContent}
                onChange={e => setAdContent(e.target.value)}
                rows={6}
              />

              {templates.length > 0 && (
                <div>
                  <Label className="text-xs mb-1 block">Or use a template:</Label>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {templates.map(t => (
                      <button
                        key={t.id}
                        onClick={() => setAdContent(t.content)}
                        className="w-full text-left p-2 rounded-lg border border-border hover:border-primary/50 transition-colors"
                      >
                        <p className="text-xs font-bold">{t.title}</p>
                        <p className="text-[10px] text-muted-foreground">{t.category}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </Card>

            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setStep(1)}>← Back</Button>
              <Button className="flex-1" onClick={handleBook} disabled={booking || !adContent.trim()}>
                {booking ? "Processing..." : `Pay ₦${total.toLocaleString()} →`}
              </Button>
            </div>
          </>
        )}

        {/* Step 3: Confirmation */}
        {step === 3 && (
          <div className="text-center py-8">
            <CheckCircle size={60} className="mx-auto text-primary mb-4" />
            <h2 className="text-xl font-bold mb-2">Booking Confirmed!</h2>
            <p className="text-sm text-muted-foreground mb-6">
              Your promotion has been booked. The promoter will review and post your ad.
            </p>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => navigate("/bookings")}>View Bookings</Button>
              <Button className="flex-1" onClick={() => navigate("/promoters")}>Browse More</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BookingPage;
