import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/use-toast";
import { ArrowLeft, Upload, CheckCircle, Image as ImageIcon, Link as LinkIcon, X, CreditCard, Coins } from "lucide-react";
import SEO from "@/components/SEO";

type PayMethod = "credits" | "paystack";

const BookingPage = () => {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const { user, creditBalance, refreshCredits } = useAuth();
  const [groups, setGroups] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [step, setStep] = useState(1);
  const [adContent, setAdContent] = useState("");
  const [adLink, setAdLink] = useState("");
  const [flyerUrl, setFlyerUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [commission, setCommission] = useState(10);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [payMethod, setPayMethod] = useState<PayMethod>("credits");

  const groupIds = (groupId || "").split(",").filter(Boolean);

  useEffect(() => {
    if (!user) { navigate("/auth"); return; }
    if (groupIds.length === 0) return;
    const load = async () => {
      const [{ data: g }, { data: t }, { data: s }] = await Promise.all([
        supabase.from("promoter_groups").select("*, promoter_profiles(*)").in("id", groupIds),
        supabase.from("promotion_templates").select("*").eq("is_active", true),
        supabase.from("admin_settings").select("value").eq("key", "commission_percent").maybeSingle(),
      ]);
      setGroups(g || []);
      setTemplates(t || []);
      setCommission(parseInt(s?.value || "10"));
      setLoading(false);
    };
    load();
  }, [groupId, user]);

  const handleFlyerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!user || !e.target.files?.[0]) return;
    const file = e.target.files[0];
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "Image too large", description: "Max 5MB", variant: "destructive" });
      return;
    }
    setUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const path = `${user.id}/flyer-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("ad-content").upload(path, file);
      if (upErr) throw upErr;
      const { data } = supabase.storage.from("ad-content").getPublicUrl(path);
      setFlyerUrl(data.publicUrl);
      toast({ title: "Flyer uploaded ✅" });
    } catch (err: any) {
      toast({ title: "Upload failed", description: err.message, variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (groups.length === 0) return <div className="min-h-screen flex items-center justify-center">Groups not found</div>;

  const subtotal = groups.reduce((s, g) => s + Number(g.price_per_post), 0);
  const commissionAmount = Math.ceil(subtotal * commission / 100);
  const total = subtotal + commissionAmount;

  const handleBook = async () => {
    if (!user) return;
    if (!adContent.trim()) {
      toast({ title: "Please enter your ad content", variant: "destructive" });
      return;
    }
    if (payMethod === "credits" && creditBalance < total) {
      toast({ title: "Insufficient credits", description: `You need ${total} credits. You have ${creditBalance}.`, variant: "destructive" });
      return;
    }

    setBooking(true);
    try {
      const fullContent = adLink.trim() ? `${adContent.trim()}\n\n🔗 ${adLink.trim()}` : adContent.trim();

      // Create one pending booking per group
      const bookingsToInsert = groups.map(g => {
        const price = Number(g.price_per_post);
        const groupCommission = Math.ceil(price * commission / 100);
        return {
          business_id: user.id,
          promoter_id: g.promoter_id,
          group_id: g.id,
          ad_content: fullContent,
          ad_image_url: flyerUrl,
          amount: price,
          commission: groupCommission,
          status: "pending",
          payment_method: payMethod,
          paystack_status: payMethod === "paystack" ? "pending" : null,
        };
      });
      const { data: created, error } = await supabase.from("bookings").insert(bookingsToInsert).select("id");
      if (error) throw error;

      if (payMethod === "credits") {
        await supabase.from("profiles").update({ credit_balance: creditBalance - total }).eq("id", user.id);
        await supabase.from("credit_transactions").insert({
          user_id: user.id,
          amount: -total,
          type: "booking",
          description: `Booking ${groups.length} group${groups.length > 1 ? "s" : ""}`,
        });

        const notified = new Set<string>();
        for (const g of groups) {
          const promoterUserId = g.promoter_profiles?.user_id;
          if (!promoterUserId || notified.has(promoterUserId)) continue;
          notified.add(promoterUserId);
          await supabase.from("notifications").insert({
            user_id: promoterUserId,
            title: "📢 New Booking!",
            message: `You have a new promotion booking for "${g.group_name}"`,
            type: "booking",
            link: "/promoter/dashboard",
          });
        }

        await refreshCredits();
        toast({ title: "Booking confirmed! 🎉" });
        setStep(3);
      } else {
        // Paystack flow
        const { data, error: fnErr } = await supabase.functions.invoke("paystack-init-payment", {
          body: {
            booking_ids: (created || []).map(b => b.id),
            total_ngn: total,
            callback_url: `${window.location.origin}/bookings?paystack_ref=`,
          },
        });
        if (fnErr || !data?.authorization_url) throw new Error(fnErr?.message || "Could not start payment");
        window.location.href = `${data.authorization_url}`;
      }
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setBooking(false);
    }
  };

  return (
    <>
      <SEO title={`Book Promoter – I Dey Buy WhatsApp`} description={`Book a WhatsApp group promotion securely with credits or Paystack.`} />
      <div className="min-h-screen bg-background pb-6">
      <div className="bg-gradient-to-r from-primary to-accent text-primary-foreground px-4 py-3 flex items-center gap-3 sticky top-0 z-50">
        <button onClick={() => navigate(-1)}><ArrowLeft size={20} /></button>
        <span className="font-bold">Book Promotion</span>
      </div>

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

      <div className="px-4 space-y-4 animate-fade-in">
        {step === 1 && (
          <>
            <Card className="p-4 space-y-2">
              <h3 className="font-bold text-sm">Selected Groups ({groups.length})</h3>
              {groups.map(g => (
                <div key={g.id} className="flex items-center justify-between text-xs border-b last:border-0 pb-2 last:pb-0">
                  <div>
                    <p className="font-bold">{g.group_name}</p>
                    <p className="text-muted-foreground text-[10px]">{g.niche} • {g.members_count} members</p>
                  </div>
                  <span className="font-bold text-primary">₦{Number(g.price_per_post).toLocaleString()}</span>
                </div>
              ))}
            </Card>

            <Card className="p-4">
              <h4 className="font-bold text-sm mb-2">Pricing</h4>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Subtotal ({groups.length} post{groups.length > 1 ? "s" : ""})</span><span>₦{subtotal.toLocaleString()}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Platform fee ({commission}%)</span><span>₦{commissionAmount.toLocaleString()}</span></div>
                <div className="flex justify-between font-bold border-t pt-1 mt-1"><span>Total</span><span className="text-primary">₦{total.toLocaleString()}</span></div>
              </div>
            </Card>

            <Card className="p-4 space-y-2">
              <p className="text-xs font-bold">Choose payment method</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPayMethod("credits")}
                  className={`p-3 rounded-lg border text-left transition-colors ${payMethod === "credits" ? "border-primary bg-primary/5" : "border-border"}`}
                >
                  <Coins size={16} className="mb-1 text-primary" />
                  <p className="text-xs font-bold">Credits</p>
                  <p className="text-[9px] text-muted-foreground">Balance: {creditBalance}</p>
                </button>
                <button
                  type="button"
                  onClick={() => setPayMethod("paystack")}
                  className={`p-3 rounded-lg border text-left transition-colors ${payMethod === "paystack" ? "border-primary bg-primary/5" : "border-border"}`}
                >
                  <CreditCard size={16} className="mb-1 text-primary" />
                  <p className="text-xs font-bold">Paystack</p>
                  <p className="text-[9px] text-muted-foreground">Card • Bank • Transfer</p>
                </button>
              </div>
            </Card>

            <Button className="w-full" onClick={() => setStep(2)}>Continue to Ad Content →</Button>
          </>
        )}

        {step === 2 && (
          <>
            {templates.length > 0 && (
              <Card className="p-4 space-y-2">
                <Label className="text-xs">Choose a template (optional)</Label>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {templates.map(t => (
                    <button key={t.id} onClick={() => { setAdContent(t.content); setSelectedTemplateId(t.id); }}
                      className={`w-full text-left p-2 rounded-lg border transition-colors ${
                        selectedTemplateId === t.id ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
                      }`}>
                      <p className="text-xs font-bold">{t.title}</p>
                      <p className="text-[10px] text-muted-foreground">{t.category}</p>
                    </button>
                  ))}
                </div>
              </Card>
            )}

            <Card className="p-4 space-y-3">
              <div>
                <Label className="text-xs mb-1 block">Ad Write-up *</Label>
                <Textarea placeholder="Write your promotion message here..." value={adContent} onChange={e => setAdContent(e.target.value)} rows={5} />
              </div>
              <div>
                <Label className="text-xs mb-1 block flex items-center gap-1"><LinkIcon size={11} /> Link (optional)</Label>
                <Input type="url" placeholder="https://your-link.com" value={adLink} onChange={e => setAdLink(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs mb-1 block flex items-center gap-1"><ImageIcon size={11} /> Flyer (optional)</Label>
                {flyerUrl ? (
                  <div className="relative">
                    <img src={flyerUrl} alt="Flyer" className="w-full h-40 object-cover rounded-lg" />
                    <button onClick={() => setFlyerUrl(null)} className="absolute top-2 right-2 bg-destructive text-destructive-foreground rounded-full p-1">
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary/50">
                    <Upload size={20} className="text-muted-foreground mb-1" />
                    <span className="text-xs text-muted-foreground">{uploading ? "Uploading..." : "Tap to upload flyer"}</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleFlyerUpload} disabled={uploading} />
                  </label>
                )}
              </div>
            </Card>

            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setStep(1)}>← Back</Button>
              <Button className="flex-1" onClick={handleBook} disabled={booking || !adContent.trim()}>
                {booking ? "Processing..." : payMethod === "paystack" ? `Pay ₦${total.toLocaleString()} via Paystack` : `Pay ${total} credits`}
              </Button>
            </div>
          </>
        )}

        {step === 3 && (
          <div className="text-center py-8 animate-scale-in">
            <CheckCircle size={60} className="mx-auto text-primary mb-4" />
            <h2 className="text-xl font-bold mb-2">Booking Confirmed!</h2>
            <p className="text-sm text-muted-foreground mb-6">
              {groups.length} promoter booking{groups.length > 1 ? "s" : ""} created. Promoters have been notified.
            </p>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => navigate("/bookings")}>View Bookings</Button>
              <Button className="flex-1" onClick={() => navigate("/promoters")}>Browse More</Button>
            </div>
          </div>
        )}
      </div>
    </div>
    </>
  );
};

export default BookingPage;
