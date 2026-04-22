import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import ThemedTopBar from "@/components/themed/ThemedTopBar";
import ThemedBottomNav from "@/components/themed/ThemedBottomNav";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/use-toast";
import { Star, CheckCircle, AlertTriangle, ExternalLink, Megaphone } from "lucide-react";
import SEO from "@/components/SEO";

const STEPS: Record<string, number> = { pending: 0, approved: 1, posted: 2, completed: 3, disputed: 2 };
const STEP_LABELS = ["Pending", "Approved", "Posted", "Completed"];

const BookingsPage = () => {
  const { user, refreshCredits } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [disputeId, setDisputeId] = useState<string | null>(null);
  const [disputeReason, setDisputeReason] = useState("");
  const [ggdId, setGgdId] = useState<string | null>(null);
  const [ggdDays, setGgdDays] = useState("7");
  const [ggdUrl, setGgdUrl] = useState("");

  useEffect(() => {
    if (!user) { navigate("/auth"); return; }
    loadBookings();

    // Verify Paystack reference if returned
    const ref = searchParams.get("paystack_ref") || searchParams.get("reference") || searchParams.get("trxref");
    if (ref) {
      (async () => {
        const { data, error } = await supabase.functions.invoke("paystack-verify", { body: { reference: ref } });
        if (error) toast({ title: "Verify failed", description: error.message, variant: "destructive" });
        else toast({ title: "Payment verified ✅", description: "Promoters have been notified" });
        searchParams.delete("paystack_ref"); searchParams.delete("reference"); searchParams.delete("trxref");
        setSearchParams(searchParams, { replace: true });
        loadBookings();
      })();
    }

    // Realtime updates on bookings
    const channel = supabase
      .channel("biz-bookings-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "bookings", filter: `business_id=eq.${user.id}` }, () => loadBookings())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const loadBookings = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("bookings")
      .select("*, promoter_groups(group_name, niche, group_link), promoter_profiles(brand_name, id, user_id)")
      .eq("business_id", user.id)
      .order("created_at", { ascending: false });
    setBookings(data || []);
    setLoading(false);
  };

  const confirmDelivery = async (bookingId: string) => {
    const booking = bookings.find(b => b.id === bookingId);
    if (!booking) return;
    const promoterUserId = booking.promoter_profiles?.user_id;
    if (promoterUserId) {
      const amount = Number(booking.amount) - Number(booking.commission);
      if (booking.payment_method === "paystack" && booking.paystack_status === "success") {
        // credit promoter wallet (NGN)
        const { data: pProfile } = await supabase.from("profiles").select("wallet_balance").eq("id", promoterUserId).single();
        if (pProfile) {
          await supabase.from("profiles").update({ wallet_balance: Number(pProfile.wallet_balance || 0) + amount }).eq("id", promoterUserId);
        }
      } else {
        // credit promoter credits
        const { data: pProfile } = await supabase.from("profiles").select("credit_balance").eq("id", promoterUserId).single();
        if (pProfile) {
          await supabase.from("profiles").update({ credit_balance: pProfile.credit_balance + amount }).eq("id", promoterUserId);
          await supabase.from("credit_transactions").insert({
            user_id: promoterUserId, amount, type: "earning",
            description: `Promotion earning: ${booking.promoter_groups?.group_name}`,
          });
        }
      }
      // notify promoter
      await supabase.from("notifications").insert({
        user_id: promoterUserId,
        title: "🎉 Payment Released",
        message: `Business confirmed delivery. ₦${amount.toLocaleString()} credited to your ${booking.payment_method === "paystack" ? "wallet" : "credits"}.`,
        type: "credit",
        link: "/promoter/dashboard",
      });
    }

    await supabase.from("bookings").update({
      status: "completed", escrow_released: true, completed_at: new Date().toISOString(),
    }).eq("id", bookingId);
    toast({ title: "Delivery confirmed! ✅" });
    loadBookings();
  };

  const submitDispute = async (bookingId: string) => {
    if (!disputeReason.trim()) { toast({ title: "Add a reason", variant: "destructive" }); return; }
    await supabase.from("bookings").update({ status: "disputed", disputed_at: new Date().toISOString() }).eq("id", bookingId);
    // Trigger AI summary for admin
    await supabase.functions.invoke("ai-dispute-summary", { body: { booking_id: bookingId, dispute_reason: disputeReason } });
    toast({ title: "Dispute raised", description: "Admin will review. AI summary sent." });
    setDisputeId(null); setDisputeReason("");
    loadBookings();
  };

  const submitReview = async (bookingId: string, promoterProfileId: string) => {
    if (!user) return;
    const { error } = await supabase.from("reviews").insert({
      booking_id: bookingId, business_id: user.id, promoter_id: promoterProfileId,
      rating: reviewRating, comment: reviewComment.trim() || null,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    const { data: allReviews } = await supabase.from("reviews").select("rating").eq("promoter_id", promoterProfileId);
    if (allReviews && allReviews.length > 0) {
      const avg = allReviews.reduce((s, r) => s + r.rating, 0) / allReviews.length;
      await supabase.from("promoter_profiles").update({ avg_rating: parseFloat(avg.toFixed(2)), total_orders: allReviews.length }).eq("id", promoterProfileId);
    }
    toast({ title: "Review submitted! ⭐" });
    setReviewingId(null); setReviewComment(""); setReviewRating(5);
  };

  const publishToGgd = async (bookingId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke("publish-booking-to-ggd", {
        body: { booking_id: bookingId, duration_days: parseInt(ggdDays), target_url: ggdUrl },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      toast({ title: "Published to GGD ✅" });
      await refreshCredits();
      setGgdId(null); setGgdDays("7"); setGgdUrl("");
      loadBookings();
    } catch (err: any) {
      toast({ title: "Publish failed", description: err.message, variant: "destructive" });
    }
  };

  const getStatusColor = (status: string) => ({
    pending: "bg-accent/10 text-accent",
    approved: "bg-blue-500/10 text-blue-600",
    posted: "bg-primary/10 text-primary",
    completed: "bg-primary/10 text-primary",
    disputed: "bg-destructive/10 text-destructive",
  }[status] || "bg-muted text-muted-foreground");

  return (
    <>
      <SEO title={`My Bookings – I Dey Buy WhatsApp`} description={`Track your active and completed promotion bookings in one place.`} />
      <div className="min-h-screen bg-background pb-20">
      <ThemedTopBar />
      <div className="p-4 space-y-3 animate-fade-in">
        <h1 className="font-bold text-lg">My Bookings</h1>

        {loading ? (
          <p className="text-center text-muted-foreground py-8">Loading...</p>
        ) : bookings.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <p className="text-3xl mb-2">📋</p>
            <p className="text-sm">No bookings yet</p>
            <Button size="sm" className="mt-3" onClick={() => navigate("/promoters")}>Find Promoters</Button>
          </div>
        ) : (
          bookings.map(b => {
            const stepIdx = STEPS[b.status] ?? 0;
            return (
              <Card key={b.id} className="p-4 hover:shadow-md transition-shadow animate-fade-in">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-sm truncate">{b.promoter_groups?.group_name || "Group"}</h4>
                    <p className="text-xs text-muted-foreground">{b.promoter_profiles?.brand_name || "Promoter"}</p>
                  </div>
                  <Badge className={`text-[9px] ${getStatusColor(b.status)}`}>{b.status}</Badge>
                </div>

                {/* Status timeline */}
                <div className="flex items-center justify-between mt-3 mb-1">
                  {STEP_LABELS.map((label, i) => (
                    <div key={label} className="flex-1 flex flex-col items-center">
                      <div className={`w-3 h-3 rounded-full ${
                        b.status === "disputed" && i === 2 ? "bg-destructive animate-pulse" :
                        i <= stepIdx ? "bg-primary" : "bg-muted"
                      }`} />
                      <p className={`text-[9px] mt-1 ${i <= stepIdx ? "text-foreground font-medium" : "text-muted-foreground"}`}>{label}</p>
                    </div>
                  ))}
                </div>
                <div className="h-0.5 bg-muted rounded -mt-3 mb-3 mx-3 relative">
                  <div className="absolute inset-y-0 left-0 bg-primary rounded transition-all" style={{ width: `${(stepIdx / 3) * 100}%` }} />
                </div>

                {b.ad_content && (
                  <p className="text-[10px] text-muted-foreground line-clamp-2 bg-muted/50 p-2 rounded">{b.ad_content}</p>
                )}

                <div className="flex items-center justify-between mt-2 text-xs">
                  <span className="text-muted-foreground">{new Date(b.created_at).toLocaleDateString()}</span>
                  <span className="text-primary font-bold">₦{Number(b.amount).toLocaleString()}</span>
                </div>

                {/* Group join link — unlocks after pending+ */}
                {b.promoter_groups?.group_link && b.status !== "disputed" && (
                  <a href={b.promoter_groups.group_link} target="_blank" rel="noopener noreferrer">
                    <Button size="sm" variant="outline" className="w-full mt-2 text-xs">
                      <ExternalLink size={11} className="mr-1" /> Join group to verify post
                    </Button>
                  </a>
                )}

                {/* Promoter's posted proof link */}
                {b.posted_proof_link && (
                  <a href={b.posted_proof_link} target="_blank" rel="noopener noreferrer">
                    <Button size="sm" variant="secondary" className="w-full mt-2 text-xs">
                      <ExternalLink size={11} className="mr-1" /> View posted proof
                    </Button>
                  </a>
                )}

                {/* Actions */}
                {b.status === "posted" && (
                  <div className="flex gap-2 mt-3">
                    <Button size="sm" className="flex-1 text-xs" onClick={() => confirmDelivery(b.id)}>
                      <CheckCircle size={12} className="mr-1" /> Confirm
                    </Button>
                    <Button size="sm" variant="destructive" className="flex-1 text-xs" onClick={() => setDisputeId(b.id)}>
                      <AlertTriangle size={12} className="mr-1" /> Dispute
                    </Button>
                  </div>
                )}

                {disputeId === b.id && (
                  <div className="mt-3 pt-3 border-t space-y-2 animate-fade-in">
                    <Textarea placeholder="Why are you raising a dispute? (AI will summarize for admin)" value={disputeReason} onChange={e => setDisputeReason(e.target.value)} rows={3} />
                    <div className="flex gap-2">
                      <Button size="sm" variant="destructive" className="flex-1" onClick={() => submitDispute(b.id)}>Submit dispute</Button>
                      <Button size="sm" variant="outline" onClick={() => { setDisputeId(null); setDisputeReason(""); }}>Cancel</Button>
                    </div>
                  </div>
                )}

                {b.status === "completed" && !reviewingId && (
                  <Button size="sm" variant="outline" className="w-full mt-2 text-xs" onClick={() => setReviewingId(b.id)}>
                    ⭐ Leave Review
                  </Button>
                )}

                {/* GGD publish */}
                {b.paystack_status === "success" || b.payment_method === "credits" ? (
                  !b.ggd_published ? (
                    <Button size="sm" variant="secondary" className="w-full mt-2 text-xs" onClick={() => setGgdId(b.id)}>
                      <Megaphone size={11} className="mr-1" /> Publish to GGD Ad Network (optional)
                    </Button>
                  ) : (
                    <Badge className="mt-2 bg-primary/10 text-primary text-[9px]">📢 Published to GGD</Badge>
                  )
                ) : null}

                {ggdId === b.id && (
                  <div className="mt-3 pt-3 border-t space-y-2 animate-fade-in">
                    <Input type="number" placeholder="Duration in days" value={ggdDays} onChange={e => setGgdDays(e.target.value)} />
                    <Input type="url" placeholder="Target URL (optional)" value={ggdUrl} onChange={e => setGgdUrl(e.target.value)} />
                    <p className="text-[10px] text-muted-foreground">Costs platform credits (set by admin).</p>
                    <div className="flex gap-2">
                      <Button size="sm" className="flex-1" onClick={() => publishToGgd(b.id)}>Publish</Button>
                      <Button size="sm" variant="outline" onClick={() => setGgdId(null)}>Cancel</Button>
                    </div>
                  </div>
                )}

                {reviewingId === b.id && (
                  <div className="mt-3 pt-3 border-t space-y-2">
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map(i => (
                        <button key={i} onClick={() => setReviewRating(i)}>
                          <Star size={20} className={i <= reviewRating ? "text-accent fill-accent" : "text-muted"} />
                        </button>
                      ))}
                    </div>
                    <Textarea placeholder="Write a review..." value={reviewComment} onChange={e => setReviewComment(e.target.value)} rows={2} />
                    <div className="flex gap-2">
                      <Button size="sm" className="flex-1" onClick={() => submitReview(b.id, b.promoter_profiles?.id)}>Submit</Button>
                      <Button size="sm" variant="outline" onClick={() => setReviewingId(null)}>Cancel</Button>
                    </div>
                  </div>
                )}
              </Card>
    </>
            );
          })
        )}
      </div>
      <ThemedBottomNav />
    </div>
  );
};

export default BookingsPage;
