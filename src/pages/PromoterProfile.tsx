import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import GroupDetailModal from "@/components/GroupDetailModal";
import { ArrowLeft, ShieldCheck, Star, Users, Zap, MessageCircle, Calendar, Clock } from "lucide-react";
import SEO from "@/components/SEO";

const PromoterProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [promoter, setPromoter] = useState<any>(null);
  const [groups, setGroups] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [bookedGroupIds, setBookedGroupIds] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<string[]>([]);
  const [openGroup, setOpenGroup] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      const [{ data: p }, { data: g }, { data: r }] = await Promise.all([
        supabase.from("promoter_profiles").select("*").eq("id", id).single(),
        supabase.from("promoter_groups").select("*").eq("promoter_id", id).eq("is_active", true),
        supabase.from("reviews").select("*, profiles:business_id(username)").eq("promoter_id", id).order("created_at", { ascending: false }).limit(10),
      ]);
      let prof: any = p;
      if (p) {
        const { data: userProfile } = await supabase.from("profiles").select("avatar_url, username").eq("id", p.user_id).maybeSingle();
        prof = { ...p, profiles: userProfile };
      }
      setPromoter(prof);
      setGroups(g || []);
      setReviews(r || []);

      // Which groups has this user already booked?
      if (user && g && g.length > 0) {
        const { data: myBookings } = await supabase
          .from("bookings")
          .select("group_id")
          .eq("business_id", user.id)
          .in("group_id", g.map((x: any) => x.id))
          .in("status", ["pending", "approved", "posted", "completed"]);
        setBookedGroupIds(new Set((myBookings || []).map((b: any) => b.group_id)));
      }

      setLoading(false);
    };
    load();
  }, [id, user]);

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (!promoter) return <div className="min-h-screen flex items-center justify-center">Promoter not found</div>;

  const totalMembers = groups.reduce((s, g) => s + (g.members_count || 0), 0);

  const handleChat = async () => {
    if (!user) { navigate("/auth"); return; }
    const { data: existing } = await supabase
      .from("conversations")
      .select("id")
      .or(`and(buyer_id.eq.${user.id},seller_id.eq.${promoter.user_id}),and(buyer_id.eq.${promoter.user_id},seller_id.eq.${user.id})`)
      .maybeSingle();
    if (existing) navigate(`/chat/${existing.id}`);
    else {
      const { data } = await supabase.from("conversations").insert({ buyer_id: user.id, seller_id: promoter.user_id }).select("id").single();
      if (data) navigate(`/chat/${data.id}`);
    }
  };

  const toggleSelect = (gid: string) => {
    setSelected(prev => prev.includes(gid) ? prev.filter(x => x !== gid) : [...prev, gid]);
  };

  return (
    <>
      <SEO title={`Promoter Profile – I Dey Buy WhatsApp`} description={`View promoter details, groups, pricing and reviews before booking.`} />
      <div className="min-h-screen bg-background pb-6">
      <div className="bg-gradient-to-br from-primary to-accent text-primary-foreground px-4 py-4 animate-fade-in">
        <button onClick={() => navigate(-1)} className="mb-3"><ArrowLeft size={20} /></button>
        <div className="flex items-start gap-4">
          {promoter.profiles?.avatar_url ? (
            <img src={promoter.profiles.avatar_url} alt={promoter.brand_name} className="w-16 h-16 rounded-2xl object-cover border-2 border-white/40" />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center text-2xl font-bold">
              {promoter.brand_name[0].toUpperCase()}
            </div>
          )}
          <div className="flex-1">
            <div className="flex items-center gap-1.5">
              <h1 className="font-bold text-xl">{promoter.brand_name}</h1>
              {promoter.is_verified && <ShieldCheck size={18} />}
            </div>
            <div className="flex items-center gap-3 mt-1 text-sm opacity-90">
              <span className="flex items-center gap-1"><Star size={14} className="fill-current" /> {Number(promoter.avg_rating).toFixed(1)}</span>
              <span className="flex items-center gap-1"><Users size={14} /> {totalMembers.toLocaleString()}</span>
              <span className="flex items-center gap-1">{promoter.total_orders} orders</span>
            </div>
            <Badge className="mt-2 bg-white/20 text-white border-0 text-[10px]">
              <Zap size={10} className="mr-0.5" />
              {promoter.engagement_score === "high" ? "High" : promoter.engagement_score === "medium" ? "Medium" : "Low"} Engagement
            </Badge>
          </div>
        </div>
      </div>

      <div className="px-4 mt-4 space-y-4 animate-fade-in">
        {promoter.bio && (
          <Card className="p-4">
            <h3 className="font-bold text-sm mb-1">About</h3>
            <p className="text-xs text-muted-foreground whitespace-pre-wrap">{promoter.bio}</p>
          </Card>
        )}

        {(promoter.availability_days?.length > 0 || promoter.availability_times) && (
          <Card className="p-4">
            <h3 className="font-bold text-sm mb-2">Availability</h3>
            {promoter.availability_days?.length > 0 && (
              <div className="flex gap-1 flex-wrap mb-1">
                <Calendar size={12} className="text-muted-foreground mt-0.5" />
                {promoter.availability_days.map((d: string) => (
                  <Badge key={d} variant="secondary" className="text-[9px]">{d}</Badge>
                ))}
              </div>
            )}
            {promoter.availability_times && (
              <p className="text-xs text-muted-foreground flex items-center gap-1"><Clock size={12} /> {promoter.availability_times}</p>
            )}
          </Card>
        )}

        <Button variant="outline" className="w-full" onClick={handleChat}>
          <MessageCircle size={16} className="mr-2" /> Chat with Promoter
        </Button>

        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-bold text-sm">WhatsApp Groups ({groups.length})</h3>
            {selected.length > 0 && <span className="text-[10px] text-muted-foreground">{selected.length} selected</span>}
          </div>
          <p className="text-[10px] text-muted-foreground mb-2">Tap a group to view details, then add to booking</p>
          <div className="space-y-2">
            {groups.map(g => {
              const isSelected = selected.includes(g.id);
              return (
                <Card
                  key={g.id}
                  className={`p-4 cursor-pointer transition-all hover:shadow-md ${isSelected ? "ring-2 ring-primary bg-primary/5" : ""}`}
                  onClick={() => setOpenGroup(g)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <input type="checkbox" checked={isSelected} readOnly className="accent-primary" />
                        <h4 className="font-bold text-sm">{g.group_name}</h4>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 ml-6">{g.niche}</p>
                      <div className="flex items-center gap-3 mt-2 ml-6 text-xs text-muted-foreground">
                        <span className="flex items-center gap-0.5"><Users size={11} /> {g.members_count.toLocaleString()}</span>
                        <span>👁 {g.avg_views} views</span>
                        <span>💬 {g.avg_replies} replies</span>
                      </div>
                      {(g.tags || []).length > 0 && (
                        <div className="flex gap-1 mt-2 ml-6 flex-wrap">
                          {g.tags.map((t: string) => (
                            <Badge key={t} variant="secondary" className="text-[8px] px-1.5 py-0">{t}</Badge>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="text-right shrink-0 ml-3">
                      <p className="text-lg font-bold text-primary">₦{Number(g.price_per_post).toLocaleString()}</p>
                      <p className="text-[9px] text-muted-foreground">per post</p>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
          {selected.length > 0 && (
            <div className="sticky bottom-4 mt-4">
              <Button className="w-full shadow-lg animate-scale-in" size="lg" onClick={() => navigate(`/book/${selected.join(",")}`)}>
                Book {selected.length} Group{selected.length > 1 ? "s" : ""} →
              </Button>
            </div>
          )}
        </div>

        <div>
          <h3 className="font-bold text-sm mb-2">Reviews ({reviews.length})</h3>
          {reviews.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-4">No reviews yet</p>
          ) : (
            <div className="space-y-2">
              {reviews.map(r => (
                <Card key={r.id} className="p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="flex">
                      {[1, 2, 3, 4, 5].map(i => (
                        <Star key={i} size={12} className={i <= r.rating ? "text-accent fill-accent" : "text-muted"} />
                      ))}
                    </div>
                    <span className="text-xs text-muted-foreground">by {r.profiles?.username || "User"}</span>
                  </div>
                  {r.comment && <p className="text-xs text-muted-foreground">{r.comment}</p>}
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      <GroupDetailModal
        open={!!openGroup}
        onClose={() => setOpenGroup(null)}
        group={openGroup}
        promoter={promoter}
        hasBooked={openGroup ? bookedGroupIds.has(openGroup.id) : false}
        isSelected={openGroup ? selected.includes(openGroup.id) : false}
        onToggleSelect={() => { if (openGroup) toggleSelect(openGroup.id); }}
      />
    </div>
    </>
  );
};

export default PromoterProfile;
