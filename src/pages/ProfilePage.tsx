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
import { LogOut, Edit, Wallet, Camera, Megaphone, Briefcase, ShieldCheck } from "lucide-react";
import SEO from "@/components/SEO";

const ProfilePage = () => {
  const { user, profile, creditBalance, signOut, refreshProfile, isAdmin, isPromoter, promoterProfile } = useAuth();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({ username: "", full_name: "", phone: "", business_name: "" });

  useEffect(() => {
    if (!user) { navigate("/auth"); return; }
    if (profile) setForm({
      username: profile.username || "",
      full_name: profile.full_name || "",
      phone: profile.phone || "",
      business_name: profile.business_name || "",
    });
  }, [user, profile]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!user || !e.target.files?.[0]) return;
    const file = e.target.files[0];
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "Image too large", description: "Max 5MB", variant: "destructive" });
      return;
    }
    setUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const path = `${user.id}/avatar-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const { data } = supabase.storage.from("avatars").getPublicUrl(path);
      await supabase.from("profiles").update({ avatar_url: data.publicUrl }).eq("id", user.id);
      await refreshProfile();
      toast({ title: "Profile photo updated ✅" });
    } catch (err: any) {
      toast({ title: "Upload failed", description: err.message, variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!user) return;
    const { error } = await supabase.from("profiles").update(form).eq("id", user.id);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Profile updated ✅" });
    setEditing(false);
    await refreshProfile();
  };

  const handleLogout = async () => {
    await signOut();
    navigate("/auth");
  };

  return (
    <>
      <SEO title={`My Profile – I Dey Buy WhatsApp`} description={`Manage your profile, settings and preferences on I Dey Buy WhatsApp.`} />
      <div className="min-h-screen bg-background pb-20 animate-fade-in">
      <ThemedTopBar />
      <div className="p-4 space-y-4">
        <Card className="p-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="relative">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="Avatar" className="w-16 h-16 rounded-full object-cover border-2 border-primary" />
              ) : (
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-primary-foreground font-bold text-2xl">
                  {(profile?.username || profile?.full_name || "U")[0].toUpperCase()}
                </div>
              )}
              <label className="absolute bottom-0 right-0 bg-primary text-primary-foreground rounded-full p-1.5 cursor-pointer shadow-md hover:scale-110 transition-transform">
                <Camera size={11} />
                <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} disabled={uploading} />
              </label>
            </div>
            <div className="flex-1">
              <h2 className="font-bold flex items-center gap-1.5">
                {profile?.full_name || profile?.username || "User"}
                {isPromoter && promoterProfile?.is_verified && <ShieldCheck size={14} className="text-primary" />}
              </h2>
              <p className="text-xs text-muted-foreground">{user?.email}</p>
              <div className="flex items-center gap-1 text-xs text-accent mt-1 font-bold">
                <Wallet size={12} /> {creditBalance} credits
              </div>
            </div>
            <Button size="sm" variant="outline" onClick={() => setEditing(!editing)}>
              <Edit size={14} />
            </Button>
          </div>

          {uploading && <p className="text-[10px] text-center text-muted-foreground mb-2">Uploading photo...</p>}

          {editing && (
            <div className="space-y-3 border-t pt-4 animate-fade-in">
              <div className="space-y-1">
                <Label className="text-xs">Username</Label>
                <Input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Full Name</Label>
                <Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Business Name</Label>
                <Input value={form.business_name} onChange={(e) => setForm({ ...form, business_name: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">WhatsApp Number</Label>
                <Input placeholder="08139044595" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <Button size="sm" onClick={handleSave}>Save Profile</Button>
            </div>
          )}
        </Card>

        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" className="h-auto py-3 flex flex-col gap-1 hover:scale-[1.02] transition-transform" onClick={() => navigate("/bookings")}>
            <Briefcase size={18} className="text-primary" />
            <span className="text-xs">My Bookings</span>
          </Button>
          {isPromoter || promoterProfile ? (
            <Button variant="outline" className="h-auto py-3 flex flex-col gap-1 hover:scale-[1.02] transition-transform" onClick={() => navigate("/promoter/dashboard")}>
              <ShieldCheck size={18} className="text-accent" />
              <span className="text-xs">Promoter Hub</span>
            </Button>
          ) : (
            <Button variant="outline" className="h-auto py-3 flex flex-col gap-1 hover:scale-[1.02] transition-transform" onClick={() => navigate("/promoter/apply")}>
              <Megaphone size={18} className="text-accent" />
              <span className="text-xs">Become Promoter</span>
            </Button>
          )}
        </div>

        {isAdmin && (
          <Button variant="outline" className="w-full border-accent text-accent" onClick={() => navigate("/admin")}>
            🛡️ Admin Dashboard
          </Button>
        )}

        <Button variant="destructive" className="w-full" onClick={handleLogout}>
          <LogOut size={16} className="mr-2" /> Sign Out
        </Button>
      </div>
      <ThemedBottomNav />
    </div>
    </>
  );
};

export default ProfilePage;
