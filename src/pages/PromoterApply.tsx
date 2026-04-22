import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { toast } from "@/components/ui/use-toast";
import { ArrowLeft, Upload, Camera } from "lucide-react";
import SEO from "@/components/SEO";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const PromoterApply = () => {
  const { user, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [brandName, setBrandName] = useState(profile?.business_name || profile?.username || "");
  const [bio, setBio] = useState("");
  const [whatsapp, setWhatsapp] = useState(profile?.phone || "");
  const [days, setDays] = useState<string[]>([]);
  const [times, setTimes] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile?.avatar_url || null);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);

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
      setAvatarUrl(data.publicUrl);
      await supabase.from("profiles").update({ avatar_url: data.publicUrl }).eq("id", user.id);
      await refreshProfile();
      toast({ title: "Photo uploaded ✅" });
    } catch (err: any) {
      toast({ title: "Upload failed", description: err.message, variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const toggleDay = (d: string) => {
    setDays(prev => prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!brandName.trim() || !whatsapp.trim()) {
      toast({ title: "Fill required fields", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.from("promoter_profiles").insert({
        user_id: user.id,
        brand_name: brandName.trim(),
        bio: bio.trim() || null,
        whatsapp_contact: whatsapp.trim(),
        availability_days: days,
        availability_times: times.trim() || null,
      });
      if (error) throw error;

      await supabase.from("profiles").update({ is_promoter: true, user_type: "promoter" }).eq("id", user.id);
      await refreshProfile();
      toast({ title: "Application submitted! 🎉", description: "You'll be notified once approved." });
      navigate("/promoter/dashboard");
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <SEO title={`Become a Promoter – I Dey Buy WhatsApp`} description={`Apply to become a verified WhatsApp group promoter and start earning today.`} />
      <div className="min-h-screen bg-background pb-6">
      <div className="bg-gradient-to-r from-primary to-accent text-primary-foreground px-4 py-3 flex items-center gap-3 sticky top-0 z-50">
        <button onClick={() => navigate(-1)}><ArrowLeft size={20} /></button>
        <span className="font-bold">Become a Promoter</span>
      </div>

      <form onSubmit={handleSubmit} className="p-4 space-y-4">
        <Card className="p-4 space-y-3">
          <h3 className="font-bold text-sm">Your Promoter Profile</h3>
          <div className="flex flex-col items-center gap-2">
            <div className="relative">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Avatar" className="w-20 h-20 rounded-full object-cover border-2 border-primary" />
              ) : (
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-bold text-2xl">
                  {(brandName[0] || "?").toUpperCase()}
                </div>
              )}
              <label className="absolute bottom-0 right-0 bg-primary text-primary-foreground rounded-full p-1.5 cursor-pointer">
                <Camera size={12} />
                <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} disabled={uploading} />
              </label>
            </div>
            <p className="text-[10px] text-muted-foreground">{uploading ? "Uploading..." : "Tap to upload profile photo"}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Brand Name *</Label>
            <Input placeholder="Your brand or name" value={brandName} onChange={e => setBrandName(e.target.value)} required />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Bio</Label>
            <Textarea placeholder="Tell businesses about yourself..." value={bio} onChange={e => setBio(e.target.value)} rows={3} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">WhatsApp Number *</Label>
            <Input placeholder="08139044595" value={whatsapp} onChange={e => setWhatsapp(e.target.value)} required />
          </div>
        </Card>

        <Card className="p-4 space-y-3">
          <h3 className="font-bold text-sm">Availability</h3>
          <div className="space-y-1">
            <Label className="text-xs">Available Days</Label>
            <div className="flex gap-1.5 flex-wrap">
              {DAYS.map(d => (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleDay(d)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                    days.includes(d) ? "bg-primary text-primary-foreground border-primary" : "border-border hover:border-primary/50"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Available Times</Label>
            <Input placeholder="e.g. 9am - 9pm" value={times} onChange={e => setTimes(e.target.value)} />
          </div>
        </Card>

        <p className="text-xs text-muted-foreground text-center">
          ⚡ Your profile will be reviewed by admin. You'll be notified once approved and can then add your WhatsApp groups.
        </p>

        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Submitting..." : "Submit Application"}
        </Button>
      </form>
    </div>
    </>
  );
};

export default PromoterApply;
