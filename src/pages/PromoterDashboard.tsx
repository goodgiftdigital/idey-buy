import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import ThemedBottomNav from "@/components/themed/ThemedBottomNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/use-toast";
import { ArrowLeft, Plus, Trash2, ShieldCheck, Clock, DollarSign, Users, Eye, MessageCircle } from "lucide-react";

const PromoterDashboard = () => {
  const { user, promoterProfile, refreshPromoterProfile } = useAuth();
  const navigate = useNavigate();
  const [groups, setGroups] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [earnings, setEarnings] = useState(0);
  const [showAddGroup, setShowAddGroup] = useState(false);
  const [tags, setTags] = useState<any[]>([]);
  
  // Group form
  const [gName, setGName] = useState("");
  const [gNiche, setGNiche] = useState("");
  const [gMembers, setGMembers] = useState("");
  const [gViews, setGViews] = useState("");
  const [gReplies, setGReplies] = useState("");
  const [gPrice, setGPrice] = useState("");
  const [gTags, setGTags] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) { navigate("/auth"); return; }
    if (!promoterProfile) return;
    loadData();
  }, [user, promoterProfile]);

  const loadData = async () => {
    if (!promoterProfile) return;
    const [{ data: g }, { data: b }, { data: t }] = await Promise.all([
      supabase.from("promoter_groups").select("*").eq("promoter_id", promoterProfile.id).order("created_at", { ascending: false }),
      supabase.from("bookings").select("*, promoter_groups(group_name), profiles:business_id(username)").eq("promoter_id", promoterProfile.id).order("created_at", { ascending: false }),
      supabase.from("niche_tags").select("*").order("name"),
    ]);
    setGroups(g || []);
    setBookings(b || []);
    setTags(t || []);
    // Calculate earnings from completed bookings
    const total = (b || []).filter((bk: any) => bk.status === "completed" && bk.escrow_released).reduce((s: number, bk: any) => s + Number(bk.amount) - Number(bk.commission), 0);
    setEarnings(total);
  };

  const addGroup = async () => {
    if (!promoterProfile || !gName || !gNiche || !gPrice) {
      toast({ title: "Fill required fields", variant: "destructive" });
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("promoter_groups").insert({
      promoter_id: promoterProfile.id,
      group_name: gName,
      niche: gNiche,
      members_count: parseInt(gMembers) || 0,
      avg_views: parseInt(gViews) || 0,
      avg_replies: parseInt(gReplies) || 0,
      price_per_post: parseFloat(gPrice),
      tags: gTags,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); setSaving(false); return; }
    toast({ title: "Group added! ✅" });
    setGName(""); setGNiche(""); setGMembers(""); setGViews(""); setGReplies(""); setGPrice(""); setGTags([]);
    setShowAddGroup(false);
    setSaving(false);
    loadData();
    
    // Update engagement score
    await updateEngagementScore();
  };

  const updateEngagementScore = async () => {
    if (!promoterProfile) return;
    const { data: allGroups } = await supabase.from("promoter_groups").select("avg_views, avg_replies").eq("promoter_id", promoterProfile.id);
    if (!allGroups || allGroups.length === 0) return;
    const avgViews = allGroups.reduce((s, g) => s + g.avg_views, 0) / allGroups.length;
    const avgReplies = allGroups.reduce((s, g) => s + g.avg_replies, 0) / allGroups.length;
    let score = "low";
    if (avgViews > 500 && avgReplies > 50) score = "high";
    else if (avgViews > 100) score = "medium";
    await supabase.from("promoter_profiles").update({ engagement_score: score }).eq("id", promoterProfile.id);
    await refreshPromoterProfile();
  };

  const deleteGroup = async (groupId: string) => {
    if (!confirm("Delete this group?")) return;
    await supabase.from("promoter_groups").delete().eq("id", groupId);
    setGroups(prev => prev.filter(g => g.id !== groupId));
    toast({ title: "Group deleted" });
  };

  const updateBookingStatus = async (bookingId: string, status: string) => {
    await supabase.from("bookings").update({ status, ...(status === "posted" ? {} : {}) }).eq("id", bookingId);
    toast({ title: `Booking ${status}` });
    loadData();
  };

  const isPending = promoterProfile?.verification_status === "pending";
  const isRejected = promoterProfile?.verification_status === "rejected";

  if (!promoterProfile) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
        <p className="text-lg font-bold mb-2">Not a promoter yet</p>
        <p className="text-sm text-muted-foreground mb-4">Apply to become a verified promoter</p>
        <Button onClick={() => navigate("/promoter/apply")}>Apply Now</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="bg-gradient-to-r from-primary to-accent text-primary-foreground px-4 py-3 flex items-center gap-3 sticky top-0 z-50">
        <button onClick={() => navigate("/home")}><ArrowLeft size={20} /></button>
        <span className="font-bold">Promoter Dashboard</span>
      </div>

      <div className="p-4 space-y-4">
        {/* Status banner */}
        {isPending && (
          <Card className="p-3 bg-accent/10 border-accent/30">
            <div className="flex items-center gap-2">
              <Clock size={16} className="text-accent" />
              <div>
                <p className="font-bold text-xs">Application Pending</p>
                <p className="text-[10px] text-muted-foreground">Your profile is being reviewed by admin</p>
              </div>
            </div>
          </Card>
        )}
        {isRejected && (
          <Card className="p-3 bg-destructive/10 border-destructive/30">
            <p className="font-bold text-xs text-destructive">Application Rejected</p>
            <p className="text-[10px] text-muted-foreground">Contact admin for more information</p>
          </Card>
        )}

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2">
          <Card className="p-3 text-center">
            <DollarSign size={16} className="mx-auto text-primary mb-1" />
            <p className="text-lg font-bold">₦{earnings.toLocaleString()}</p>
            <p className="text-[9px] text-muted-foreground">Earnings</p>
          </Card>
          <Card className="p-3 text-center">
            <Users size={16} className="mx-auto text-accent mb-1" />
            <p className="text-lg font-bold">{groups.length}</p>
            <p className="text-[9px] text-muted-foreground">Groups</p>
          </Card>
          <Card className="p-3 text-center">
            <Eye size={16} className="mx-auto text-primary mb-1" />
            <p className="text-lg font-bold">{promoterProfile.total_orders}</p>
            <p className="text-[9px] text-muted-foreground">Orders</p>
          </Card>
        </div>

        {/* Groups */}
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm">My Groups</h3>
          <Button size="sm" onClick={() => setShowAddGroup(!showAddGroup)}>
            <Plus size={14} className="mr-1" /> Add Group
          </Button>
        </div>

        {showAddGroup && (
          <Card className="p-4 space-y-3">
            <Input placeholder="Group name *" value={gName} onChange={e => setGName(e.target.value)} />
            <Input placeholder="Niche (e.g. Fashion) *" value={gNiche} onChange={e => setGNiche(e.target.value)} />
            <div className="grid grid-cols-3 gap-2">
              <Input placeholder="Members" type="number" value={gMembers} onChange={e => setGMembers(e.target.value)} />
              <Input placeholder="Avg Views" type="number" value={gViews} onChange={e => setGViews(e.target.value)} />
              <Input placeholder="Avg Replies" type="number" value={gReplies} onChange={e => setGReplies(e.target.value)} />
            </div>
            <Input placeholder="Price per post (₦) *" type="number" value={gPrice} onChange={e => setGPrice(e.target.value)} />
            <div>
              <Label className="text-xs mb-1 block">Tags</Label>
              <div className="flex gap-1 flex-wrap">
                {tags.map(t => (
                  <Badge
                    key={t.id}
                    variant={gTags.includes(t.name) ? "default" : "outline"}
                    className="cursor-pointer text-[9px]"
                    onClick={() => setGTags(prev => prev.includes(t.name) ? prev.filter(x => x !== t.name) : [...prev, t.name])}
                  >
                    {t.name}
                  </Badge>
                ))}
              </div>
            </div>
            <Button onClick={addGroup} className="w-full" disabled={saving}>
              {saving ? "Saving..." : "Add Group"}
            </Button>
          </Card>
        )}

        {groups.map(g => (
          <Card key={g.id} className="p-3">
            <div className="flex items-start justify-between">
              <div>
                <h4 className="font-bold text-sm">{g.group_name}</h4>
                <p className="text-xs text-muted-foreground">{g.niche} • {g.members_count} members</p>
                <p className="text-xs text-muted-foreground">👁 {g.avg_views} views • 💬 {g.avg_replies} replies</p>
                <p className="text-sm font-bold text-primary mt-1">₦{Number(g.price_per_post).toLocaleString()}/post</p>
              </div>
              <Button size="sm" variant="destructive" onClick={() => deleteGroup(g.id)}>
                <Trash2 size={12} />
              </Button>
            </div>
          </Card>
        ))}

        {/* Bookings */}
        <h3 className="font-bold text-sm mt-4">Bookings ({bookings.length})</h3>
        {bookings.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-4">No bookings yet</p>
        ) : bookings.map(b => (
          <Card key={b.id} className="p-3">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-bold text-xs">{b.promoter_groups?.group_name || "Group"}</p>
                <p className="text-[10px] text-muted-foreground">by {b.profiles?.username || "User"}</p>
                <Badge className={`text-[8px] mt-1 ${
                  b.status === "completed" ? "bg-primary/10 text-primary" : 
                  b.status === "pending" ? "bg-accent/10 text-accent" :
                  b.status === "posted" ? "bg-blue-500/10 text-blue-600" :
                  b.status === "disputed" ? "bg-destructive/10 text-destructive" :
                  "bg-muted text-muted-foreground"
                }`}>{b.status}</Badge>
              </div>
              <p className="text-sm font-bold text-primary">₦{Number(b.amount).toLocaleString()}</p>
            </div>
            {b.ad_image_url && (
              <a href={b.ad_image_url} target="_blank" rel="noopener noreferrer" className="block mt-2">
                <img src={b.ad_image_url} alt="Flyer" className="w-full h-32 object-cover rounded-lg" />
              </a>
            )}
            {b.ad_content && <p className="text-[10px] text-muted-foreground mt-2 whitespace-pre-wrap">{b.ad_content}</p>}
            {b.status === "pending" && (
              <div className="flex gap-2 mt-2">
                <Button size="sm" className="flex-1 text-xs" onClick={() => updateBookingStatus(b.id, "approved")}>Accept</Button>
                <Button size="sm" variant="destructive" className="flex-1 text-xs" onClick={() => updateBookingStatus(b.id, "disputed")}>Decline</Button>
              </div>
            )}
            {b.status === "approved" && (
              <Button size="sm" className="w-full mt-2 text-xs" onClick={() => updateBookingStatus(b.id, "posted")}>
                Mark as Posted ✅
              </Button>
            )}
          </Card>
        ))}
      </div>

      <ThemedBottomNav />
    </div>
  );
};

export default PromoterDashboard;
