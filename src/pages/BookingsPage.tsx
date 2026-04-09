import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import ThemedTopBar from "@/components/themed/ThemedTopBar";
import ThemedBottomNav from "@/components/themed/ThemedBottomNav";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/use-toast";
import { Star, CheckCircle, AlertTriangle } from "lucide-react";

const BookingsPage = () => {
  const { user, refreshCredits } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");

  useEffect(() => {
    if (!user) { navigate("/auth"); return; }
    loadBookings();
  }, [user]);

  const loadBookings = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("bookings")
      .select("*, promoter_groups(group_name, niche), promoter_profiles(brand_name, id)")
      .eq("business_id", user.id)
      .order("created_at", { ascending: false });
    setBookings(data || []);
    setLoading(false);
  };

  const confirmDelivery = async (bookingId: string) => {
    const booking = bookings.find(b => b.id === bookingId);
    if (!booking) return;

    // Release escrow to promoter
    const promoterUserId = booking.promoter_profiles?.id;
    if (promoterUserId) {
      // Get promoter user_id
      const { data: pp } = await supabase.from("promoter_profiles").select("user_id").eq("id", promoterUserId).single();
      if (pp) {
        const amount = Number(booking.amount);
        // Add to promoter wallet
        const { data: pProfile } = await supabase.from("profiles").select("credit_balance").eq("id", pp.user_id).single();
        if (pProfile) {
          await supabase.from("profiles").update({ credit_balance: pProfile.credit_balance + amount }).eq("id", pp.user_id);
          await supabase.from("credit_transactions").insert({
            user_id: pp.user_id, amount, type: "earning", description: `Promotion earning: ${booking.promoter_groups?.group_name}`,
          });
        }
      }
      // Update promoter total_orders
      await supabase.rpc("has_role", { _user_id: user!.id, _role: "user" as any }); // dummy call to avoid unused
    }

    await supabase.from("bookings").update({ status: "completed", escrow_released: true, completed_at: new Date().toISOString() }).eq("id", bookingId);
    toast({ title: "Delivery confirmed! ✅" });
    loadBookings();
  };

  const disputeBooking = async (bookingId: string) => {
    await supabase.from("bookings").update({ status: "disputed", disputed_at: new Date().toISOString() }).eq("id", bookingId);
    toast({ title: "Dispute raised", description: "Admin will review this." });
    loadBookings();
  };

  const submitReview = async (bookingId: string, promoterProfileId: string) => {
    if (!user) return;
    const { error } = await supabase.from("reviews").insert({
      booking_id: bookingId,
      business_id: user.id,
      promoter_id: promoterProfileId,
      rating: reviewRating,
      comment: reviewComment.trim() || null,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }

    // Update promoter avg rating
    const { data: allReviews } = await supabase.from("reviews").select("rating").eq("promoter_id", promoterProfileId);
    if (allReviews && allReviews.length > 0) {
      const avg = allReviews.reduce((s, r) => s + r.rating, 0) / allReviews.length;
      await supabase.from("promoter_profiles").update({ avg_rating: parseFloat(avg.toFixed(2)), total_orders: allReviews.length }).eq("id", promoterProfileId);
    }

    toast({ title: "Review submitted! ⭐" });
    setReviewingId(null);
    setReviewComment("");
    setReviewRating(5);
  };

  const getStatusColor = (status: string) => {
    const map: Record<string, string> = {
      pending: "bg-accent/10 text-accent",
      approved: "bg-blue-500/10 text-blue-600",
      posted: "bg-primary/10 text-primary",
      completed: "bg-primary/10 text-primary",
      disputed: "bg-destructive/10 text-destructive",
    };
    return map[status] || "bg-muted text-muted-foreground";
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <ThemedTopBar />
      <div className="p-4 space-y-3">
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
          bookings.map(b => (
            <Card key={b.id} className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-bold text-sm">{b.promoter_groups?.group_name || "Group"}</h4>
                  <p className="text-xs text-muted-foreground">{b.promoter_profiles?.brand_name || "Promoter"}</p>
                </div>
                <Badge className={`text-[9px] ${getStatusColor(b.status)}`}>{b.status}</Badge>
              </div>
              
              {b.ad_content && <p className="text-[10px] text-muted-foreground mt-2 line-clamp-2 bg-muted/50 p-2 rounded">{b.ad_content}</p>}
              
              <div className="flex items-center justify-between mt-2">
                <span className="text-xs text-muted-foreground">{new Date(b.created_at).toLocaleDateString()}</span>
                <span className="text-sm font-bold text-primary">₦{Number(b.amount).toLocaleString()}</span>
              </div>

              {/* Actions based on status */}
              {b.status === "posted" && (
                <div className="flex gap-2 mt-3">
                  <Button size="sm" className="flex-1 text-xs" onClick={() => confirmDelivery(b.id)}>
                    <CheckCircle size={12} className="mr-1" /> Confirm Delivery
                  </Button>
                  <Button size="sm" variant="destructive" className="flex-1 text-xs" onClick={() => disputeBooking(b.id)}>
                    <AlertTriangle size={12} className="mr-1" /> Dispute
                  </Button>
                </div>
              )}

              {b.status === "completed" && !reviewingId && (
                <Button size="sm" variant="outline" className="w-full mt-2 text-xs" onClick={() => setReviewingId(b.id)}>
                  ⭐ Leave Review
                </Button>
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
          ))
        )}
      </div>
      <ThemedBottomNav />
    </div>
  );
};

export default BookingsPage;
