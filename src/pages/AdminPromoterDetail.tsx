import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "@/components/ui/use-toast";
import {
  ArrowLeft, ShieldCheck, Ban, CheckCircle, XCircle, Star, Users as UsersIcon,
  MessageSquare, Calendar, CreditCard, Building2, Save, ExternalLink, Trash2, Award, Sparkles,
} from "lucide-react";
import SEO from "@/components/SEO";

const AdminPromoterDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [promoter, setPromoter] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [groups, setGroups] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [subscription, setSubscription] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [banReason, setBanReason] = useState("");

  // Paystack credentials form
  const [paystackPub, setPaystackPub] = useState("");
  const [subaccountCode, setSubaccountCode] = useState("");
  const [bankName, setBankName] = useState("");
  const [bankAccount, setBankAccount] = useState("");
  const [accountName, setAccountName] = useState("");
  const [savingPaystack, setSavingPaystack] = useState(false);

  useEffect(() => {
    if (!user || !isAdmin) { navigate("/"); return; }
    if (!id) return;
    const load = async () => {
      const { data: p } = await supabase.from("promoter_profiles").select("*").eq("id", id).maybeSingle();
      if (!p) { setLoading(false); return; }
      setPromoter(p);
      setBanReason(p.banned_reason || "");
      setPaystackPub(p.paystack_public_key || "");
      setSubaccountCode(p.paystack_subaccount_code || "");
      setBankName(p.bank_name || "");
      setBankAccount(p.bank_account || "");
      setAccountName(p.account_name || "");

      const [{ data: prof }, { data: gs }, { data: bks }, { data: rvs }, { data: sub }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", p.user_id).maybeSingle(),
        supabase.from("promoter_groups").select("*").eq("promoter_id", id).order("created_at", { ascending: false }),
        supabase.from("bookings").select("*, profiles:business_id(username, full_name)").eq("promoter_id", id).order("created_at", { ascending: false }),
        supabase.from("reviews").select("*, profiles:business_id(username)").eq("promoter_id", id).order("created_at", { ascending: false }),
        supabase.from("promoter_subscriptions").select("*, subscription_plans(name, price_ngn, interval)").eq("promoter_user_id", p.user_id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
      ]);
      setProfile(prof);
      setGroups(gs || []);
      setBookings(bks || []);
      setReviews(rvs || []);
      setSubscription(sub);
      setLoading(false);
    };
    load();
  }, [id, user, isAdmin]);

  const approve = async () => {
    if (!id) return;
    await supabase.from("promoter_profiles").update({ verification_status: "approved", is_verified: true }).eq("id", id);
    if (promoter) await supabase.from("notifications").insert({ user_id: promoter.user_id, title: "🎉 You're Approved!", message: "Your promoter profile has been verified.", type: "system", link: "/promoter/dashboard" });
    setPromoter({ ...promoter, verification_status: "approved", is_verified: true });
    toast({ title: "Promoter approved ✅" });
  };

  const reject = async () => {
    if (!id) return;
    await supabase.from("promoter_profiles").update({ verification_status: "rejected", is_verified: false }).eq("id", id);
    if (promoter) await supabase.from("notifications").insert({ user_id: promoter.user_id, title: "Application Update", message: "Your promoter application was not approved.", type: "system" });
    setPromoter({ ...promoter, verification_status: "rejected" });
    toast({ title: "Promoter rejected" });
  };

  const ban = async () => {
    if (!id) return;
    const reason = banReason || "Violation of platform policy";
    await supabase.from("promoter_profiles").update({ is_banned: true, banned_reason: reason, banned_at: new Date().toISOString() }).eq("id", id);
    if (promoter) await supabase.from("notifications").insert({ user_id: promoter.user_id, title: "🚫 Account Suspended", message: `Your promoter account has been suspended. Reason: ${reason}`, type: "system" });
    setPromoter({ ...promoter, is_banned: true, banned_reason: reason });
    toast({ title: "Promoter banned 🚫" });
  };

  const unban = async () => {
    if (!id) return;
    await supabase.from("promoter_profiles").update({ is_banned: false, banned_reason: null, banned_at: null }).eq("id", id);
    if (promoter) await supabase.from("notifications").insert({ user_id: promoter.user_id, title: "✅ Account Restored", message: "Your promoter account has been reinstated.", type: "system" });
    setPromoter({ ...promoter, is_banned: false, banned_reason: null });
    toast({ title: "Promoter unbanned ✅" });
  };

  const toggleFeatured = async () => {
    if (!id || !promoter) return;
    const next = !promoter.is_featured;
    const featured_until = next ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() : null;
    await supabase.from("promoter_profiles").update({ is_featured: next, featured_until }).eq("id", id);
    setPromoter({ ...promoter, is_featured: next, featured_until });
    toast({ title: next ? "Featured for 7 days ⭐" : "Removed from featured" });
  };

  const savePaystack = async () => {
    if (!id) return;
    setSavingPaystack(true);
    const { error } = await supabase.from("promoter_profiles").update({
      paystack_public_key: paystackPub || null,
      paystack_subaccount_code: subaccountCode || null,
      bank_name: bankName || null,
      bank_account: bankAccount || null,
      account_name: accountName || null,
    }).eq("id", id);
    setSavingPaystack(false);
    if (error) { toast({ title: "Save failed", description: error.message, variant: "destructive" }); return; }
    setPromoter({ ...promoter, paystack_public_key: paystackPub, paystack_subaccount_code: subaccountCode, bank_name: bankName, bank_account: bankAccount, account_name: accountName });
    toast({ title: "Paystack credentials saved ✅" });
  };

  const clearPaystack = async () => {
    if (!id) return;
    await supabase.from("promoter_profiles").update({
      paystack_public_key: null, paystack_subaccount_code: null,
    }).eq("id", id);
    setPaystackPub(""); setSubaccountCode("");
    setPromoter({ ...promoter, paystack_public_key: null, paystack_subaccount_code: null });
    toast({ title: "Paystack credentials cleared" });
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading promoter…</div>;
  if (!promoter) return <div className="min-h-screen flex items-center justify-center">Promoter not found</div>;

  const initials = (promoter.brand_name || "P").slice(0, 2).toUpperCase();
  const totalEarnings = bookings.filter(b => b.status === "completed").reduce((s, b) => s + Number(b.amount), 0);
  const avgRating = reviews.length > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : "—";

  return (
    <div className="min-h-screen bg-background pb-8">
      <SEO
        title={`${promoter.brand_name} – Promoter Admin View`}
        description={`Full admin view of promoter ${promoter.brand_name}: groups, bookings, reviews, Paystack and ban controls.`}
      />
      <header className="bg-gradient-to-r from-primary to-accent text-white px-4 py-3 flex items-center gap-3 sticky top-0 z-50">
        <button onClick={() => navigate("/admin")} aria-label="Back"><ArrowLeft size={20} /></button>
        <h1 className="font-bold text-base">Promoter Details</h1>
      </header>

      <main className="p-4 space-y-4">
        {/* Header card */}
        <Card className="p-4">
          <div className="flex items-start gap-4">
            <Avatar className="h-20 w-20 ring-2 ring-primary/20">
              <AvatarImage src={profile?.avatar_url || undefined} alt={promoter.brand_name} />
              <AvatarFallback className="text-xl bg-primary/10 text-primary">{initials}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-bold text-lg truncate">{promoter.brand_name}</h2>
                {promoter.is_verified && <ShieldCheck size={16} className="text-primary" />}
                {promoter.is_featured && <Award size={14} className="text-accent" />}
              </div>
              <p className="text-xs text-muted-foreground">@{profile?.username || "—"}</p>
              <div className="flex gap-1 mt-1 flex-wrap">
                <Badge className={`text-[9px] ${
                  promoter.verification_status === "approved" ? "bg-primary/10 text-primary" :
                  promoter.verification_status === "pending" ? "bg-accent/10 text-accent" :
                  "bg-destructive/10 text-destructive"
                }`}>{promoter.verification_status}</Badge>
                {promoter.is_banned && <Badge variant="destructive" className="text-[9px]">BANNED</Badge>}
                <Badge variant="outline" className="text-[9px]">{promoter.engagement_score}</Badge>
              </div>
            </div>
          </div>

          {promoter.bio && <p className="text-xs mt-3 text-muted-foreground">{promoter.bio}</p>}

          <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
            <div className="flex items-center gap-2"><MessageSquare size={12} className="text-muted-foreground" /><span>{promoter.whatsapp_contact}</span></div>
            <div className="flex items-center gap-2"><Calendar size={12} className="text-muted-foreground" /><span>{promoter.availability_times || "—"}</span></div>
          </div>
          {promoter.banned_reason && (
            <div className="mt-2 p-2 bg-destructive/10 rounded text-[11px] text-destructive">
              <strong>Ban reason:</strong> {promoter.banned_reason}
            </div>
          )}
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-2">
          <Card className="p-2 text-center">
            <Star size={14} className="mx-auto text-accent" />
            <p className="text-[9px] text-muted-foreground">Rating</p>
            <p className="font-bold text-sm">{avgRating}</p>
          </Card>
          <Card className="p-2 text-center">
            <UsersIcon size={14} className="mx-auto text-primary" />
            <p className="text-[9px] text-muted-foreground">Groups</p>
            <p className="font-bold text-sm">{groups.length}</p>
          </Card>
          <Card className="p-2 text-center">
            <Sparkles size={14} className="mx-auto text-accent" />
            <p className="text-[9px] text-muted-foreground">Orders</p>
            <p className="font-bold text-sm">{bookings.length}</p>
          </Card>
          <Card className="p-2 text-center">
            <CreditCard size={14} className="mx-auto text-primary" />
            <p className="text-[9px] text-muted-foreground">Earned ₦</p>
            <p className="font-bold text-sm">{totalEarnings.toLocaleString()}</p>
          </Card>
        </div>

        {/* Subscription */}
        {subscription && (
          <Card className="p-3">
            <h3 className="font-bold text-sm mb-1">📋 Subscription</h3>
            <div className="flex justify-between items-center text-xs">
              <div>
                <p className="font-medium">{subscription.subscription_plans?.name || "Plan"}</p>
                <p className="text-[10px] text-muted-foreground">
                  ₦{Number(subscription.subscription_plans?.price_ngn || 0).toLocaleString()}/{subscription.subscription_plans?.interval}
                </p>
              </div>
              <Badge className={subscription.status === "active" ? "bg-primary/10 text-primary" : "bg-muted"}>
                {subscription.status}
              </Badge>
            </div>
          </Card>
        )}

        {/* Verification controls */}
        {promoter.verification_status === "pending" && (
          <Card className="p-3 space-y-2">
            <h3 className="font-bold text-sm">⏳ Pending Verification</h3>
            <div className="flex gap-2">
              <Button onClick={approve} className="flex-1" size="sm"><CheckCircle size={14} className="mr-1" /> Approve</Button>
              <Button onClick={reject} variant="destructive" className="flex-1" size="sm"><XCircle size={14} className="mr-1" /> Reject</Button>
            </div>
          </Card>
        )}

        {/* Ban controls */}
        {promoter.verification_status === "approved" && (
          <Card className="p-3 space-y-2">
            <h3 className="font-bold text-sm">🛡️ Account Status</h3>
            {!promoter.is_banned ? (
              <>
                <Input placeholder="Ban reason (optional)" value={banReason} onChange={e => setBanReason(e.target.value)} className="text-xs" />
                <Button onClick={ban} variant="destructive" className="w-full" size="sm"><Ban size={14} className="mr-1" /> Ban Promoter</Button>
                <Button onClick={toggleFeatured} variant="outline" className="w-full" size="sm">
                  <Award size={14} className="mr-1" /> {promoter.is_featured ? "Remove Featured" : "Mark as Featured (7 days)"}
                </Button>
              </>
            ) : (
              <Button onClick={unban} className="w-full" size="sm"><CheckCircle size={14} className="mr-1" /> Unban Promoter</Button>
            )}
          </Card>
        )}

        {/* Paystack credentials manager */}
        <Card className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm flex items-center gap-1"><CreditCard size={14} /> Paystack Credentials</h3>
            {(promoter.paystack_subaccount_code || promoter.paystack_public_key) && (
              <Badge className="bg-primary/10 text-primary text-[9px]">Configured</Badge>
            )}
          </div>
          <p className="text-[10px] text-muted-foreground">
            When set, this promoter receives Paystack payments directly to their subaccount. Otherwise, payments route to the platform wallet.
          </p>
          <div className="space-y-2">
            <div>
              <Label className="text-[10px]">Paystack Public Key</Label>
              <Input value={paystackPub} onChange={e => setPaystackPub(e.target.value)} placeholder="pk_live_xxxx or pk_test_xxxx" className="text-xs" />
            </div>
            <div>
              <Label className="text-[10px]">Paystack Subaccount Code</Label>
              <Input value={subaccountCode} onChange={e => setSubaccountCode(e.target.value)} placeholder="ACCT_xxxxxxx" className="text-xs" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-[10px]">Bank Name</Label>
                <Input value={bankName} onChange={e => setBankName(e.target.value)} placeholder="GTBank" className="text-xs" />
              </div>
              <div>
                <Label className="text-[10px]">Account Number</Label>
                <Input value={bankAccount} onChange={e => setBankAccount(e.target.value)} placeholder="0123456789" className="text-xs" />
              </div>
            </div>
            <div>
              <Label className="text-[10px]">Account Name</Label>
              <Input value={accountName} onChange={e => setAccountName(e.target.value)} placeholder="John Doe" className="text-xs" />
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={savePaystack} disabled={savingPaystack} className="flex-1" size="sm">
              <Save size={14} className="mr-1" /> {savingPaystack ? "Saving…" : "Save"}
            </Button>
            {(promoter.paystack_subaccount_code || promoter.paystack_public_key) && (
              <Button onClick={clearPaystack} variant="outline" size="sm">
                <Trash2 size={14} />
              </Button>
            )}
          </div>
        </Card>

        {/* Groups */}
        <Card className="p-4">
          <h3 className="font-bold text-sm mb-2">📱 Groups ({groups.length})</h3>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {groups.length === 0 && <p className="text-[11px] text-muted-foreground text-center py-3">No groups listed</p>}
            {groups.map(g => (
              <div key={g.id} className="border border-border rounded p-2 text-[11px]">
                <div className="flex justify-between">
                  <p className="font-medium">{g.group_name}</p>
                  <p className="font-bold text-primary">₦{Number(g.price_per_post).toLocaleString()}</p>
                </div>
                <div className="flex justify-between mt-1 text-[10px] text-muted-foreground">
                  <span>{g.niche}</span>
                  <span>{g.members_count} members</span>
                </div>
                {g.group_link && (
                  <a href={g.group_link} target="_blank" rel="noopener noreferrer" className="text-primary text-[10px] flex items-center gap-1 mt-1">
                    <ExternalLink size={10} /> Open group
                  </a>
                )}
              </div>
            ))}
          </div>
        </Card>

        {/* Bookings */}
        <Card className="p-4">
          <h3 className="font-bold text-sm mb-2">📦 Recent Bookings</h3>
          <div className="space-y-1 max-h-48 overflow-y-auto">
            {bookings.length === 0 && <p className="text-[11px] text-muted-foreground text-center py-3">No bookings yet</p>}
            {bookings.slice(0, 20).map(b => (
              <div key={b.id} className="flex justify-between items-center text-[11px] border-b border-border/50 py-1">
                <div>
                  <p className="font-medium">{b.profiles?.username || "—"}</p>
                  <p className="text-[9px] text-muted-foreground">{new Date(b.created_at).toLocaleDateString()}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-primary">₦{Number(b.amount).toLocaleString()}</p>
                  <Badge className="text-[8px]" variant="outline">{b.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Reviews */}
        <Card className="p-4">
          <h3 className="font-bold text-sm mb-2">⭐ Reviews ({reviews.length})</h3>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {reviews.length === 0 && <p className="text-[11px] text-muted-foreground text-center py-3">No reviews yet</p>}
            {reviews.map(r => (
              <div key={r.id} className="border border-border rounded p-2 text-[11px]">
                <div className="flex justify-between">
                  <p className="font-medium">{r.profiles?.username || "Anon"}</p>
                  <span className="text-accent">{"★".repeat(r.rating)}</span>
                </div>
                {r.comment && <p className="text-[10px] text-muted-foreground mt-1">{r.comment}</p>}
              </div>
            ))}
          </div>
        </Card>

        <Button onClick={() => navigate(`/admin/user/${promoter.user_id}`)} variant="outline" className="w-full" size="sm">
          <Building2 size={14} className="mr-2" /> View User Account
        </Button>
      </main>
    </div>
  );
};

export default AdminPromoterDetail;
