import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import ThemedTopBar from "@/components/themed/ThemedTopBar";
import ThemedBottomNav from "@/components/themed/ThemedBottomNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/use-toast";
import { ArrowLeft, Megaphone, Clock, CheckCircle, XCircle, Loader2 } from "lucide-react";
import SEO from "@/components/SEO";

const CreateAdPage = () => {
  const { user, creditBalance, refreshCredits } = useAuth();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [durationDays, setDurationDays] = useState(7);
  const [loading, setLoading] = useState(false);
  const [myAds, setMyAds] = useState<any[]>([]);
  const [costPerDay, setCostPerDay] = useState(1);
  const [loadingAds, setLoadingAds] = useState(true);

  useEffect(() => {
    if (!user) { navigate("/auth"); return; }
    loadData();
  }, [user]);

  const loadData = async () => {
    setLoadingAds(true);
    const [{ data: ads }, { data: costSetting }] = await Promise.all([
      supabase
        .from("platform_ads")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("admin_settings")
        .select("value")
        .eq("key", "ad_credit_per_day")
        .maybeSingle(),
    ]);
    setMyAds(ads || []);
    setCostPerDay(parseInt(costSetting?.value || "1"));
    setLoadingAds(false);
  };

  const totalCost = durationDays * costPerDay;

  const createAd = async () => {
    if (!title || !targetUrl) {
      toast({ title: "Title and URL are required", variant: "destructive" });
      return;
    }
    if (creditBalance < totalCost) {
      toast({ title: "Not enough credits", description: `You need ${totalCost} credits. You have ${creditBalance}.`, variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      // Deduct credits
      await supabase.from("profiles").update({ credit_balance: creditBalance - totalCost }).eq("id", user!.id);
      await supabase.from("credit_transactions").insert({
        user_id: user!.id, amount: -totalCost, type: "ad_creation",
        description: `Ad: "${title}" (${durationDays} days)`,
      });

      // Check auto-approval
      const { data: autoApprove } = await supabase
        .from("admin_settings")
        .select("value")
        .eq("key", "ad_auto_approve")
        .maybeSingle();

      const isAutoApproved = autoApprove?.value === "true";
      const status = isAutoApproved ? "active" : "pending";

      const adData: any = {
        user_id: user!.id,
        title,
        description,
        target_url: targetUrl,
        image_url: imageUrl || null,
        duration_days: durationDays,
        credit_cost: totalCost,
        status,
      };

      if (isAutoApproved) {
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + durationDays);
        adData.published_at = new Date().toISOString();
        adData.expires_at = expiresAt.toISOString();
      }

      const { data: newAd, error } = await supabase.from("platform_ads").insert(adData).select().single();
      if (error) throw error;

      // If auto-approved, publish to GGD
      if (isAutoApproved && newAd) {
        await supabase.functions.invoke("publish-ad", {
          body: { action: "publish", ad_id: newAd.id },
        });
      }

      await refreshCredits();
      toast({ title: isAutoApproved ? "Ad is live! 🎉" : "Ad submitted for review! ⏳" });
      setTitle(""); setDescription(""); setTargetUrl(""); setImageUrl("");
      loadData();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const deleteAd = async (id: string) => {
    await supabase.from("platform_ads").delete().eq("id", id);
    setMyAds((prev) => prev.filter((a) => a.id !== id));
    toast({ title: "Ad deleted" });
  };

  const statusIcon = (s: string) => {
    if (s === "active") return <CheckCircle size={12} className="text-primary" />;
    if (s === "pending") return <Clock size={12} className="text-accent" />;
    if (s === "rejected") return <XCircle size={12} className="text-destructive" />;
    return <Clock size={12} className="text-muted-foreground" />;
  };

  const statusColor = (s: string) => {
    if (s === "active") return "bg-primary/10 text-primary";
    if (s === "pending") return "bg-accent/10 text-accent";
    if (s === "rejected") return "bg-destructive/10 text-destructive";
    return "bg-muted text-muted-foreground";
  };

  return (
    <>
      <SEO title={`Create Ad – I Dey Buy WhatsApp`} description={`Launch a new ad campaign across the I Dey Buy WhatsApp promoter network.`} />
      <div className="min-h-screen bg-background pb-20">
      <ThemedTopBar />

      <div className="px-4 py-4">
        <div className="flex items-center gap-2 mb-4">
          <button onClick={() => navigate(-1)}><ArrowLeft size={20} /></button>
          <Megaphone size={20} className="text-primary" />
          <h1 className="font-bold text-lg">Create Advert</h1>
        </div>

        {/* Cost info */}
        <Card className="p-3 mb-4 bg-accent/10 border-accent/30">
          <p className="text-xs font-medium">💰 Ad pricing: <strong>{costPerDay} credit{costPerDay > 1 ? "s" : ""}</strong> per day</p>
          <p className="text-xs text-muted-foreground mt-1">Your balance: <strong>{creditBalance} credits</strong></p>
        </Card>

        {/* Create form */}
        <Card className="p-4 space-y-3 mb-6">
          <div>
            <Label className="text-xs">Ad Title *</Label>
            <Input placeholder="Your ad headline" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Description</Label>
            <Textarea placeholder="Describe your ad..." value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
          </div>
          <div>
            <Label className="text-xs">Target URL *</Label>
            <Input placeholder="https://..." value={targetUrl} onChange={(e) => setTargetUrl(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Image URL (optional)</Label>
            <Input placeholder="https://image..." value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Duration (1-30 days)</Label>
            <Input type="number" min={1} max={30} value={durationDays} onChange={(e) => setDurationDays(Math.min(30, Math.max(1, parseInt(e.target.value) || 1)))} />
          </div>

          <div className="bg-muted rounded-lg p-3 text-center">
            <p className="text-xs text-muted-foreground">Total Cost</p>
            <p className="text-xl font-bold text-primary">{totalCost} Credits</p>
            <p className="text-[10px] text-muted-foreground">{durationDays} days × {costPerDay} credit/day</p>
          </div>

          <Button onClick={createAd} disabled={loading || creditBalance < totalCost} className="w-full">
            {loading ? <><Loader2 size={14} className="animate-spin mr-1" /> Creating...</> : `Create Ad (${totalCost} credits)`}
          </Button>
          {creditBalance < totalCost && (
            <p className="text-xs text-destructive text-center">Not enough credits. <button onClick={() => navigate("/wallet")} className="underline">Top up</button></p>
          )}
        </Card>

        {/* My Ads */}
        <h2 className="font-bold text-sm mb-2">My Adverts</h2>
        {loadingAds ? (
          <div className="text-center py-8 text-muted-foreground text-sm">Loading...</div>
        ) : myAds.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Megaphone size={32} className="mx-auto mb-2 opacity-40" />
            <p className="text-sm">No adverts yet</p>
          </div>
        ) : (
          <div className="space-y-2">
            {myAds.map((ad) => (
              <Card key={ad.id} className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      {statusIcon(ad.status)}
                      <span className="font-semibold text-xs line-clamp-1">{ad.title}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground line-clamp-1">{ad.target_url}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge className={`text-[8px] ${statusColor(ad.status)}`}>{ad.status}</Badge>
                      <span className="text-[9px] text-muted-foreground">{ad.duration_days}d • {ad.credit_cost} credits</span>
                    </div>
                    {ad.expires_at && (
                      <p className="text-[9px] text-muted-foreground mt-0.5">
                        Expires: {new Date(ad.expires_at).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  {ad.status === "pending" && (
                    <Button size="sm" variant="destructive" onClick={() => deleteAd(ad.id)} className="text-[10px] shrink-0">
                      Delete
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <ThemedBottomNav />
    </div>
    </>
  );
};

export default CreateAdPage;
