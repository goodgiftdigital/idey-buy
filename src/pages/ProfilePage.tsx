import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import ThemedTopBar from "@/components/themed/ThemedTopBar";
import ThemedBottomNav from "@/components/themed/ThemedBottomNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { toast } from "@/components/ui/use-toast";
import ThemedListingCard from "@/components/themed/ThemedListingCard";
import { LogOut, Edit, Wallet, Star, Trash2, Pencil } from "lucide-react";

const ProfilePage = () => {
  const { user, profile, creditBalance, signOut, refreshProfile, refreshCredits, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [myListings, setMyListings] = useState<any[]>([]);
  const [form, setForm] = useState({ username: "", full_name: "", phone: "" });
  const [featuringId, setFeaturingId] = useState<string | null>(null);
  const [featureCost, setFeatureCost] = useState(5);
  const [featureDays, setFeatureDays] = useState(7);

  useEffect(() => {
    if (!user) { navigate("/auth"); return; }
    if (profile) setForm({ username: profile.username || "", full_name: profile.full_name || "", phone: profile.phone || "" });
    supabase.from("group_listings").select("*, categories(name, icon)").eq("owner_id", user.id).order("created_at", { ascending: false })
      .then(({ data }) => setMyListings(data || []));
    supabase.from("admin_settings").select("key, value").in("key", ["feature_credit_cost", "feature_duration_days"])
      .then(({ data }) => {
        data?.forEach((s) => {
          if (s.key === "feature_credit_cost") setFeatureCost(parseInt(s.value));
          if (s.key === "feature_duration_days") setFeatureDays(parseInt(s.value));
        });
      });
  }, [user, profile]);

  const handleSave = async () => {
    if (!user) return;
    const { error } = await supabase.from("profiles").update(form).eq("id", user.id);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Profile updated! ✅" });
    setEditing(false);
    await refreshProfile();
  };

  const handleFeature = async (listingId: string) => {
    if (!user) return;
    if (creditBalance < featureCost) {
      toast({ title: "Insufficient credits", description: `Need ${featureCost} credits`, variant: "destructive" });
      return;
    }
    setFeaturingId(listingId);
    const until = new Date();
    until.setDate(until.getDate() + featureDays);
    await supabase.from("group_listings").update({ is_featured: true, featured_until: until.toISOString() }).eq("id", listingId);
    await supabase.from("profiles").update({ credit_balance: creditBalance - featureCost }).eq("id", user.id);
    await supabase.from("credit_transactions").insert({
      user_id: user.id, amount: -featureCost, type: "spend", description: "Featured a listing",
    });
    await refreshCredits();
    toast({ title: "Listing featured! 🌟", description: `Featured for ${featureDays} days. All users notified!` });
    setFeaturingId(null);
    setMyListings((prev) => prev.map((l) => l.id === listingId ? { ...l, is_featured: true } : l));
  };

  const handleDelete = async (listingId: string) => {
    if (!confirm("Are you sure you want to delete this listing?")) return;
    const { error } = await supabase.from("group_listings").delete().eq("id", listingId).eq("owner_id", user!.id);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    setMyListings((prev) => prev.filter((l) => l.id !== listingId));
    toast({ title: "Listing deleted" });
  };

  const handleLogout = async () => {
    await signOut();
    navigate("/auth");
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <ThemedTopBar />
      <div className="p-4 space-y-4">
        <Card className="p-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-bold text-xl">
              {(profile?.username || "U")[0].toUpperCase()}
            </div>
            <div className="flex-1">
              <h2 className="font-bold">{profile?.username || "User"}</h2>
              <p className="text-xs text-muted-foreground">{user?.email}</p>
              <div className="flex items-center gap-1 text-xs text-accent mt-1 font-bold">
                <Wallet size={12} /> {creditBalance} credits
              </div>
            </div>
            <Button size="sm" variant="outline" onClick={() => setEditing(!editing)}>
              <Edit size={14} />
            </Button>
          </div>

          {editing && (
            <div className="space-y-3 border-t pt-4">
              <div className="space-y-1">
                <Label className="text-xs">Username</Label>
                <Input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Full Name</Label>
                <Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">WhatsApp Number</Label>
                <Input placeholder="08139044595" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <Button size="sm" onClick={handleSave}>Save Profile</Button>
            </div>
          )}
        </Card>

        {isAdmin && (
          <Button variant="outline" className="w-full border-accent text-accent" onClick={() => navigate("/admin")}>
            🛡️ Admin Dashboard
          </Button>
        )}

        <h2 className="font-bold text-sm">My Listings ({myListings.length})</h2>
        {myListings.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground text-sm">
            <p>No listings yet</p>
            <Button size="sm" className="mt-2" onClick={() => navigate("/create-listing")}>Create Listing</Button>
          </div>
        ) : (
          <div className="space-y-3">
            {myListings.map((l) => (
              <div key={l.id}>
                <ThemedListingCard listing={l} />
                <div className="flex gap-2 mt-1">
                  <Button size="sm" variant="outline" className="flex-1 text-xs" onClick={() => navigate(`/edit-listing/${l.id}`)}>
                    <Pencil size={12} className="mr-1" /> Edit
                  </Button>
                  <Button size="sm" variant="destructive" className="text-xs" onClick={() => handleDelete(l.id)}>
                    <Trash2 size={12} />
                  </Button>
                  {!l.is_featured && (
                    <Button size="sm" variant="outline" className="flex-1 text-xs border-accent text-accent" onClick={() => handleFeature(l.id)} disabled={featuringId === l.id}>
                      <Star size={12} className="mr-1" /> Feature ({featureCost}cr)
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <Button variant="destructive" className="w-full" onClick={handleLogout}>
          <LogOut size={16} className="mr-2" /> Sign Out
        </Button>
      </div>
      <ThemedBottomNav />
    </div>
  );
};

export default ProfilePage;
