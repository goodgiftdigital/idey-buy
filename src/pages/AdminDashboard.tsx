import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Users, Settings, Image, Bell, Shield, Wallet, FolderPlus, Upload, Link, Search, Trash2, ShieldOff, Palette, Megaphone, CheckCircle, XCircle, Clock, ShieldCheck, FileText, DollarSign, BookOpen, Ban, CreditCard, Banknote, Sparkles } from "lucide-react";

const AdminDashboard = () => {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState<any[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [sliders, setSliders] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [userRoles, setUserRoles] = useState<any[]>([]);
  const [promoterApps, setPromoterApps] = useState<any[]>([]);
  const [allBookings, setAllBookings] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userSearch, setUserSearch] = useState("");
  const [aiSummarizing, setAiSummarizing] = useState<string | null>(null);
  const [banReasonMap, setBanReasonMap] = useState<Record<string, string>>({});
  const [withdrawalNoteMap, setWithdrawalNoteMap] = useState<Record<string, string>>({});
  // Plan form
  const [planName, setPlanName] = useState("");
  const [planPrice, setPlanPrice] = useState("");
  const [planInterval, setPlanInterval] = useState("monthly");
  const [planFeatures, setPlanFeatures] = useState("");

  // Form states
  const [notifTitle, setNotifTitle] = useState("");
  const [notifMessage, setNotifMessage] = useState("");
  const [notifType, setNotifType] = useState("general");
  const [sliderTitle, setSliderTitle] = useState("");
  const [sliderDesc, setSliderDesc] = useState("");
  const [sliderImage, setSliderImage] = useState("");
  const [sliderLink, setSliderLink] = useState("");
  const [sliderDays, setSliderDays] = useState("7");
  const [sliderFile, setSliderFile] = useState<File | null>(null);
  const [sliderImageMode, setSliderImageMode] = useState<"upload" | "url">("upload");
  const [fundUserId, setFundUserId] = useState("");
  const [fundAmount, setFundAmount] = useState("");
  const [catName, setCatName] = useState("");
  const [catIcon, setCatIcon] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [tplTitle, setTplTitle] = useState("");
  const [tplCategory, setTplCategory] = useState("Product Sales");
  const [tplContent, setTplContent] = useState("");

  useEffect(() => {
    if (!user || !isAdmin) { navigate("/"); return; }
    const load = async () => {
      const [{ data: u }, { data: s }, { data: sl }, { data: cats }, { data: roles }, { data: pa }, { data: bk }, { data: tpl }, { data: pl }, { data: wd }] = await Promise.all([
        supabase.from("profiles").select("*").order("created_at", { ascending: false }),
        supabase.from("admin_settings").select("*"),
        supabase.from("sliders").select("*").order("sort_order"),
        supabase.from("categories").select("*").order("name"),
        supabase.from("user_roles").select("*"),
        supabase.from("promoter_profiles").select("*").order("created_at", { ascending: false }),
        supabase.from("bookings").select("*, promoter_groups(group_name), promoter_profiles(brand_name), profiles:business_id(username)").order("created_at", { ascending: false }),
        supabase.from("promotion_templates").select("*").order("category"),
        supabase.from("subscription_plans").select("*").order("price_ngn"),
        supabase.from("withdrawal_requests").select("*").order("created_at", { ascending: false }),
      ]);
      setUsers(u || []);
      const settingsMap: Record<string, string> = {};
      s?.forEach((item) => { settingsMap[item.key] = item.value; });
      setSettings(settingsMap);
      setSliders(sl || []);
      setCategories(cats || []);
      setUserRoles(roles || []);
      setPromoterApps(pa || []);
      setAllBookings(bk || []);
      setTemplates(tpl || []);
      setPlans(pl || []);
      setWithdrawals(wd || []);
      setLoading(false);
    };
    load();
  }, [user, isAdmin]);

  const updateSetting = async (key: string, value: string) => {
    const { data: existing } = await supabase.from("admin_settings").select("id").eq("key", key).maybeSingle();
    if (existing) {
      await supabase.from("admin_settings").update({ value }).eq("key", key);
    } else {
      await supabase.from("admin_settings").insert({ key, value });
    }
    setSettings((prev) => ({ ...prev, [key]: value }));
    toast({ title: "Setting updated ✅" });
  };

  const sendNotification = async () => {
    if (!notifTitle || !notifMessage) return;
    const inserts = users.map((u) => ({ user_id: u.id, title: notifTitle, message: notifMessage, type: notifType }));
    await supabase.from("notifications").insert(inserts);
    toast({ title: "Notification sent to all users! 📢" });
    setNotifTitle(""); setNotifMessage("");
  };

  const createSlider = async () => {
    if (!sliderTitle || !user) return;
    let imageUrl = sliderImage;
    if (sliderImageMode === "upload" && sliderFile) {
      const ext = sliderFile.name.split(".").pop();
      const path = `admin/${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("slider-images").upload(path, sliderFile);
      if (error) { toast({ title: "Upload error", description: error.message, variant: "destructive" }); return; }
      const { data: urlData } = supabase.storage.from("slider-images").getPublicUrl(path);
      imageUrl = urlData.publicUrl;
    }
    if (!imageUrl) { toast({ title: "Image required", variant: "destructive" }); return; }
    const expires = new Date();
    expires.setDate(expires.getDate() + parseInt(sliderDays));
    await supabase.from("sliders").insert({ created_by: user.id, title: sliderTitle, description: sliderDesc, image_url: imageUrl, link: sliderLink, is_admin_created: true, expires_at: expires.toISOString() });
    toast({ title: "Slider created! 🖼️" });
    setSliderTitle(""); setSliderDesc(""); setSliderImage(""); setSliderLink(""); setSliderFile(null);
    const { data } = await supabase.from("sliders").select("*").order("sort_order");
    setSliders(data || []);
  };

  const fundUser = async () => {
    if (!fundUserId || !fundAmount) return;
    const amount = parseInt(fundAmount);
    const targetUser = users.find((u) => u.id === fundUserId);
    if (!targetUser) { toast({ title: "User not found", variant: "destructive" }); return; }
    await supabase.from("profiles").update({ credit_balance: targetUser.credit_balance + amount }).eq("id", fundUserId);
    await supabase.from("credit_transactions").insert({ user_id: fundUserId, amount, type: "fund", description: "Admin funding" });
    await supabase.from("notifications").insert({ user_id: fundUserId, title: "💰 Credits Added!", message: `Admin added ${amount} credits to your wallet.`, type: "credit" });
    setUsers((prev) => prev.map((u) => u.id === fundUserId ? { ...u, credit_balance: u.credit_balance + amount } : u));
    toast({ title: `Funded ${amount} credits to ${targetUser.username}! ✅` });
    setFundUserId(""); setFundAmount("");
  };

  const deleteSlider = async (id: string) => {
    await supabase.from("sliders").delete().eq("id", id);
    setSliders((prev) => prev.filter((s) => s.id !== id));
    toast({ title: "Slider deleted" });
  };

  const makeAdmin = async (userId: string) => {
    const existing = userRoles.find((r) => r.user_id === userId && r.role === "admin");
    if (existing) { toast({ title: "Already admin" }); return; }
    await supabase.from("user_roles").insert({ user_id: userId, role: "admin" as any });
    setUserRoles((prev) => [...prev, { user_id: userId, role: "admin" }]);
    toast({ title: "User promoted to admin! 🛡️" });
  };

  const removeAdmin = async (userId: string) => {
    if (userId === user?.id) { toast({ title: "Cannot remove yourself", variant: "destructive" }); return; }
    await supabase.from("user_roles").delete().eq("user_id", userId).eq("role", "admin" as any);
    setUserRoles((prev) => prev.filter((r) => !(r.user_id === userId && r.role === "admin")));
    toast({ title: "Admin role removed" });
  };

  const createCategory = async () => {
    if (!catName) return;
    const { data, error } = await supabase.from("categories").insert({ name: catName, icon: catIcon || null, description: catDesc || null }).select().single();
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    setCategories((prev) => [...prev, data]);
    toast({ title: "Category created! ✅" });
    setCatName(""); setCatIcon(""); setCatDesc("");
  };

  const deleteCategory = async (id: string) => {
    await supabase.from("categories").delete().eq("id", id);
    setCategories((prev) => prev.filter((c) => c.id !== id));
    toast({ title: "Category deleted" });
  };

  const isUserAdmin = (userId: string) => userRoles.some((r) => r.user_id === userId && r.role === "admin");

  // Promoter approval
  const approvePromoter = async (id: string) => {
    await supabase.from("promoter_profiles").update({ verification_status: "approved", is_verified: true }).eq("id", id);
    const pp = promoterApps.find(p => p.id === id);
    if (pp) {
      await supabase.from("notifications").insert({ user_id: pp.user_id, title: "🎉 You're Approved!", message: "Your promoter profile has been verified. You can now add groups and receive bookings!", type: "system", link: "/promoter/dashboard" });
    }
    setPromoterApps(prev => prev.map(p => p.id === id ? { ...p, verification_status: "approved", is_verified: true } : p));
    toast({ title: "Promoter approved! ✅" });
  };

  const rejectPromoter = async (id: string) => {
    await supabase.from("promoter_profiles").update({ verification_status: "rejected", is_verified: false }).eq("id", id);
    const pp = promoterApps.find(p => p.id === id);
    if (pp) {
      await supabase.from("notifications").insert({ user_id: pp.user_id, title: "Application Update", message: "Your promoter application was not approved at this time.", type: "system" });
    }
    setPromoterApps(prev => prev.map(p => p.id === id ? { ...p, verification_status: "rejected" } : p));
    toast({ title: "Promoter rejected" });
  };

  // Ban / unban promoter
  const banPromoter = async (id: string) => {
    const reason = banReasonMap[id] || "Violation of platform policy";
    await supabase.from("promoter_profiles").update({ is_banned: true, banned_reason: reason, banned_at: new Date().toISOString() }).eq("id", id);
    const pp = promoterApps.find(p => p.id === id);
    if (pp) {
      await supabase.from("notifications").insert({ user_id: pp.user_id, title: "🚫 Account Suspended", message: `Your promoter account has been suspended. Reason: ${reason}`, type: "system" });
    }
    setPromoterApps(prev => prev.map(p => p.id === id ? { ...p, is_banned: true, banned_reason: reason } : p));
    toast({ title: "Promoter banned 🚫" });
  };

  const unbanPromoter = async (id: string) => {
    await supabase.from("promoter_profiles").update({ is_banned: false, banned_reason: null, banned_at: null }).eq("id", id);
    const pp = promoterApps.find(p => p.id === id);
    if (pp) {
      await supabase.from("notifications").insert({ user_id: pp.user_id, title: "✅ Account Restored", message: "Your promoter account has been reinstated. Welcome back!", type: "system" });
    }
    setPromoterApps(prev => prev.map(p => p.id === id ? { ...p, is_banned: false, banned_reason: null } : p));
    toast({ title: "Promoter unbanned ✅" });
  };

  // AI dispute summarize
  const summarizeDispute = async (bookingId: string) => {
    setAiSummarizing(bookingId);
    try {
      const { error } = await supabase.functions.invoke("ai-dispute-summary", {
        body: { booking_id: bookingId, dispute_reason: "Admin requested AI review" },
      });
      if (error) throw error;
      toast({ title: "AI summary sent to admins ✨" });
    } catch (err: any) {
      toast({ title: "AI summary failed", description: err.message, variant: "destructive" });
    } finally {
      setAiSummarizing(null);
    }
  };

  // Subscription plans
  const createPlan = async () => {
    if (!planName || !planPrice) return;
    const features = planFeatures.split("\n").map(f => f.trim()).filter(Boolean);
    const { data, error } = await supabase.from("subscription_plans").insert({
      name: planName,
      price_ngn: parseFloat(planPrice),
      interval: planInterval,
      features,
    }).select().single();
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    setPlans(prev => [...prev, data]);
    toast({ title: "Plan created! ✅" });
    setPlanName(""); setPlanPrice(""); setPlanFeatures("");
  };

  const togglePlanActive = async (id: string, isActive: boolean) => {
    await supabase.from("subscription_plans").update({ is_active: !isActive }).eq("id", id);
    setPlans(prev => prev.map(p => p.id === id ? { ...p, is_active: !isActive } : p));
  };

  const deletePlan = async (id: string) => {
    await supabase.from("subscription_plans").delete().eq("id", id);
    setPlans(prev => prev.filter(p => p.id !== id));
    toast({ title: "Plan deleted" });
  };

  // Withdrawals
  const processWithdrawal = async (id: string, action: "approved" | "rejected") => {
    const w = withdrawals.find(x => x.id === id);
    if (!w) return;
    const note = withdrawalNoteMap[id] || (action === "approved" ? "Paid out" : "Rejected by admin");

    if (action === "rejected") {
      // Refund the wallet balance
      const { data: prof } = await supabase.from("profiles").select("wallet_balance").eq("id", w.promoter_user_id).single();
      if (prof) {
        await supabase.from("profiles").update({ wallet_balance: Number(prof.wallet_balance) + Number(w.amount) }).eq("id", w.promoter_user_id);
      }
    }

    await supabase.from("withdrawal_requests").update({ status: action, admin_note: note, processed_at: new Date().toISOString() }).eq("id", id);
    await supabase.from("notifications").insert({
      user_id: w.promoter_user_id,
      title: action === "approved" ? "💸 Withdrawal Paid" : "❌ Withdrawal Rejected",
      message: action === "approved"
        ? `₦${Number(w.amount).toLocaleString()} sent to ${w.bank_name} ${w.account_number}.`
        : `Your withdrawal request for ₦${Number(w.amount).toLocaleString()} was rejected. Reason: ${note}. Funds returned to wallet.`,
      type: "system",
    });
    setWithdrawals(prev => prev.map(x => x.id === id ? { ...x, status: action, admin_note: note } : x));
    toast({ title: `Withdrawal ${action} ✅` });
  };

  // Booking dispute resolution
  const resolveDispute = async (bookingId: string, action: "refund" | "release") => {
    const booking = allBookings.find(b => b.id === bookingId);
    if (!booking) return;
    if (action === "refund") {
      // Refund business
      const { data: bProfile } = await supabase.from("profiles").select("credit_balance").eq("id", booking.business_id).single();
      if (bProfile) {
        const refund = Number(booking.amount) + Number(booking.commission);
        await supabase.from("profiles").update({ credit_balance: bProfile.credit_balance + refund }).eq("id", booking.business_id);
        await supabase.from("credit_transactions").insert({ user_id: booking.business_id, amount: refund, type: "refund", description: "Booking dispute refund" });
      }
      await supabase.from("bookings").update({ status: "completed", escrow_released: false }).eq("id", bookingId);
    } else {
      // Release to promoter
      const { data: pp } = await supabase.from("promoter_profiles").select("user_id").eq("id", booking.promoter_id).single();
      if (pp) {
        const { data: pProfile } = await supabase.from("profiles").select("credit_balance").eq("id", pp.user_id).single();
        if (pProfile) {
          await supabase.from("profiles").update({ credit_balance: pProfile.credit_balance + Number(booking.amount) }).eq("id", pp.user_id);
          await supabase.from("credit_transactions").insert({ user_id: pp.user_id, amount: Number(booking.amount), type: "earning", description: "Dispute resolved - payment released" });
        }
      }
      await supabase.from("bookings").update({ status: "completed", escrow_released: true }).eq("id", bookingId);
    }
    toast({ title: `Dispute resolved: ${action === "refund" ? "Refunded" : "Released"} ✅` });
    setAllBookings(prev => prev.map(b => b.id === bookingId ? { ...b, status: "completed" } : b));
  };

  // Templates
  const createTemplate = async () => {
    if (!tplTitle || !tplContent) return;
    const { data, error } = await supabase.from("promotion_templates").insert({ title: tplTitle, category: tplCategory, content: tplContent }).select().single();
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    setTemplates(prev => [...prev, data]);
    toast({ title: "Template created! ✅" });
    setTplTitle(""); setTplContent("");
  };

  const deleteTemplate = async (id: string) => {
    await supabase.from("promotion_templates").delete().eq("id", id);
    setTemplates(prev => prev.filter(t => t.id !== id));
    toast({ title: "Template deleted" });
  };

  const filteredUsers = users.filter((u) =>
    !userSearch || (u.username || "").toLowerCase().includes(userSearch.toLowerCase()) || u.id.includes(userSearch)
  );

  const pendingPromoters = promoterApps.filter(p => p.verification_status === "pending");
  const disputedBookings = allBookings.filter(b => b.status === "disputed");

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  return (
    <div className="min-h-screen bg-background pb-4">
      <div className="bg-gradient-to-r from-primary to-accent text-white px-4 py-3 flex items-center gap-3 sticky top-0 z-50">
        <button onClick={() => navigate("/home")}><ArrowLeft size={20} /></button>
        <Shield size={20} />
        <span className="font-bold">Admin Dashboard</span>
      </div>

      <div className="p-4">
        <div className="grid grid-cols-4 gap-2 mb-4">
          <Card className="p-3 text-center">
            <p className="text-xs text-muted-foreground">Users</p>
            <p className="text-lg font-bold">{users.length}</p>
          </Card>
          <Card className="p-3 text-center">
            <p className="text-xs text-muted-foreground">Promoters</p>
            <p className="text-lg font-bold">{promoterApps.filter(p => p.verification_status === "approved").length}</p>
          </Card>
          <Card className="p-3 text-center">
            <p className="text-xs text-muted-foreground">Bookings</p>
            <p className="text-lg font-bold">{allBookings.length}</p>
          </Card>
          <Card className="p-3 text-center">
            <p className="text-xs text-muted-foreground">Pending</p>
            <p className="text-lg font-bold text-accent">{pendingPromoters.length}</p>
          </Card>
        </div>

        <Tabs defaultValue="promoters" className="w-full">
          <TabsList className="grid grid-cols-6 w-full mb-1">
            <TabsTrigger value="promoters" className="text-[10px] gap-1"><ShieldCheck size={11} /></TabsTrigger>
            <TabsTrigger value="bookings" className="text-[10px] gap-1"><BookOpen size={11} /></TabsTrigger>
            <TabsTrigger value="users" className="text-[10px] gap-1"><Users size={11} /></TabsTrigger>
            <TabsTrigger value="withdrawals" className="text-[10px] gap-1"><Banknote size={11} /></TabsTrigger>
            <TabsTrigger value="plans" className="text-[10px] gap-1"><CreditCard size={11} /></TabsTrigger>
            <TabsTrigger value="fund" className="text-[10px] gap-1"><Wallet size={11} /></TabsTrigger>
          </TabsList>
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="templates" className="text-[10px] gap-1"><FileText size={11} /></TabsTrigger>
            <TabsTrigger value="sliders" className="text-[10px] gap-1"><Image size={11} /></TabsTrigger>
            <TabsTrigger value="notify" className="text-[10px] gap-1"><Bell size={11} /></TabsTrigger>
            <TabsTrigger value="settings" className="text-[10px] gap-1"><Settings size={11} /></TabsTrigger>
          </TabsList>

          {/* PROMOTERS TAB */}
          <TabsContent value="promoters" className="space-y-3 mt-4">
            <h3 className="font-bold text-sm">Promoter Applications ({promoterApps.length})</h3>
            <div className="flex gap-2 mb-2">
              <Badge variant="outline" className="text-[9px]">Pending: {pendingPromoters.length}</Badge>
              <Badge variant="outline" className="text-[9px]">Approved: {promoterApps.filter(p => p.verification_status === "approved").length}</Badge>
            </div>
            {promoterApps.map(p => (
              <Card key={p.id} className="p-3">
                <div className="flex items-start justify-between">
                  <div className="cursor-pointer flex-1" onClick={() => navigate(`/admin/promoter/${p.id}`)}>
                    <div className="flex items-center gap-1.5">
                      <p className="font-bold text-sm">{p.brand_name}</p>
                      {p.is_verified && <ShieldCheck size={12} className="text-primary" />}
                    </div>
                    <p className="text-[10px] text-muted-foreground">{p.whatsapp_contact}</p>
                    {p.bio && <p className="text-[10px] text-muted-foreground line-clamp-1">{p.bio}</p>}
                    <Badge className={`text-[7px] mt-1 ${
                      p.verification_status === "approved" ? "bg-primary/10 text-primary" :
                      p.verification_status === "pending" ? "bg-accent/10 text-accent" :
                      "bg-destructive/10 text-destructive"
                    }`}>{p.verification_status}</Badge>
                    {p.is_banned && (
                      <Badge variant="destructive" className="text-[7px] mt-1 ml-1">BANNED</Badge>
                    )}
                    {p.banned_reason && (
                      <p className="text-[9px] text-destructive mt-1">Reason: {p.banned_reason}</p>
                    )}
                  </div>
                </div>
                {p.verification_status === "pending" && (
                  <div className="flex gap-1 mt-2">
                    <Button size="sm" className="flex-1 text-[10px]" onClick={() => approvePromoter(p.id)}>
                      <CheckCircle size={10} className="mr-0.5" /> Approve
                    </Button>
                    <Button size="sm" variant="destructive" className="flex-1 text-[10px]" onClick={() => rejectPromoter(p.id)}>
                      <XCircle size={10} className="mr-0.5" /> Reject
                    </Button>
                  </div>
                )}
                {p.verification_status === "approved" && (
                  <div className="mt-2 space-y-1">
                    {!p.is_banned ? (
                      <>
                        <Input
                          placeholder="Ban reason (optional)"
                          className="text-[10px] h-7"
                          value={banReasonMap[p.id] || ""}
                          onChange={e => setBanReasonMap(m => ({ ...m, [p.id]: e.target.value }))}
                        />
                        <Button size="sm" variant="destructive" className="w-full text-[10px]" onClick={() => banPromoter(p.id)}>
                          <Ban size={10} className="mr-1" /> Ban Promoter
                        </Button>
                      </>
                    ) : (
                      <Button size="sm" className="w-full text-[10px]" onClick={() => unbanPromoter(p.id)}>
                        <CheckCircle size={10} className="mr-1" /> Unban
                      </Button>
                    )}
                  </div>
                )}
              </Card>
            ))}
          </TabsContent>

          {/* BOOKINGS TAB */}
          <TabsContent value="bookings" className="space-y-3 mt-4">
            <h3 className="font-bold text-sm">All Bookings ({allBookings.length})</h3>
            {disputedBookings.length > 0 && (
              <Badge variant="destructive" className="text-[9px]">⚠️ {disputedBookings.length} disputed</Badge>
            )}
            {allBookings.map(b => (
              <Card key={b.id} className="p-3">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-bold text-xs">{b.promoter_groups?.group_name || "Group"}</p>
                    <p className="text-[9px] text-muted-foreground">
                      Business: {b.profiles?.username} → Promoter: {b.promoter_profiles?.brand_name}
                    </p>
                    <Badge className={`text-[7px] mt-1 ${
                      b.status === "completed" ? "bg-primary/10 text-primary" :
                      b.status === "disputed" ? "bg-destructive/10 text-destructive" :
                      b.status === "pending" ? "bg-accent/10 text-accent" :
                      "bg-muted text-muted-foreground"
                    }`}>{b.status}</Badge>
                  </div>
                  <p className="text-sm font-bold text-primary">₦{Number(b.amount).toLocaleString()}</p>
                </div>
                {b.status === "disputed" && (
                  <div className="space-y-1 mt-2">
                    <Button size="sm" variant="outline" className="w-full text-[10px]" disabled={aiSummarizing === b.id} onClick={() => summarizeDispute(b.id)}>
                      <Sparkles size={10} className="mr-1" /> {aiSummarizing === b.id ? "Summarizing…" : "AI Summarize for Admins"}
                    </Button>
                    <div className="flex gap-1">
                      <Button size="sm" className="flex-1 text-[10px]" onClick={() => resolveDispute(b.id, "release")}>
                        Release to Promoter
                      </Button>
                      <Button size="sm" variant="destructive" className="flex-1 text-[10px]" onClick={() => resolveDispute(b.id, "refund")}>
                        Refund Business
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            ))}
          </TabsContent>

          {/* USERS TAB */}
          <TabsContent value="users" className="space-y-2 mt-4">
            <h3 className="font-bold text-sm">All Users</h3>
            <div className="relative mb-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
              <Input placeholder="Search users..." value={userSearch} onChange={(e) => setUserSearch(e.target.value)} className="pl-9 text-sm" />
            </div>
            {filteredUsers.map((u) => {
              const initials = (u.username || u.full_name || "U").slice(0, 2).toUpperCase();
              return (
                <Card key={u.id} className="p-3">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      className="flex items-center gap-2 flex-1 min-w-0 text-left hover:opacity-80 transition"
                      onClick={() => navigate(`/admin/user/${u.id}`)}
                    >
                      {u.avatar_url ? (
                        <img src={u.avatar_url} alt={u.username || "User avatar"} className="h-9 w-9 rounded-full object-cover ring-1 ring-border" />
                      ) : (
                        <div className="h-9 w-9 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">{initials}</div>
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold text-sm truncate">{u.username || "No username"}</p>
                        <p className="text-xs text-muted-foreground">Credits: {u.credit_balance} • ₦{Number(u.wallet_balance || 0).toLocaleString()} • {u.user_type || "business"}</p>
                        <div className="flex gap-1 mt-0.5">
                          {isUserAdmin(u.id) && <Badge className="text-[8px] bg-accent text-accent-foreground">Admin</Badge>}
                          {u.is_promoter && <Badge className="text-[8px] bg-primary/10 text-primary">Promoter</Badge>}
                        </div>
                      </div>
                    </button>
                    <div className="flex gap-1 shrink-0">
                      {isUserAdmin(u.id) ? (
                        <Button size="sm" variant="destructive" onClick={() => removeAdmin(u.id)} className="text-xs"><ShieldOff size={12} /></Button>
                      ) : (
                        <Button size="sm" variant="outline" onClick={() => makeAdmin(u.id)} className="text-xs"><Shield size={12} /></Button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </TabsContent>

          {/* WITHDRAWALS TAB */}
          <TabsContent value="withdrawals" className="space-y-3 mt-4">
            <h3 className="font-bold text-sm">Withdrawal Requests ({withdrawals.length})</h3>
            <div className="flex gap-2">
              <Badge variant="outline" className="text-[9px]">Pending: {withdrawals.filter(w => w.status === "pending").length}</Badge>
              <Badge variant="outline" className="text-[9px]">Paid: {withdrawals.filter(w => w.status === "approved").length}</Badge>
            </div>
            {withdrawals.length === 0 && (
              <Card className="p-4 text-center text-xs text-muted-foreground">No withdrawal requests yet.</Card>
            )}
            {withdrawals.map(w => (
              <Card key={w.id} className="p-3 space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-bold text-sm">₦{Number(w.amount).toLocaleString()}</p>
                    <p className="text-[10px] text-muted-foreground">{w.bank_name} • {w.account_number}</p>
                    <p className="text-[10px]">{w.account_name}</p>
                    <Badge className={`text-[7px] mt-1 ${
                      w.status === "approved" ? "bg-primary/10 text-primary" :
                      w.status === "pending" ? "bg-accent/10 text-accent" :
                      "bg-destructive/10 text-destructive"
                    }`}>{w.status}</Badge>
                  </div>
                </div>
                {w.admin_note && <p className="text-[10px] text-muted-foreground italic">Note: {w.admin_note}</p>}
                {w.status === "pending" && (
                  <div className="space-y-1">
                    <Input
                      placeholder="Admin note (optional)"
                      className="text-[10px] h-7"
                      value={withdrawalNoteMap[w.id] || ""}
                      onChange={e => setWithdrawalNoteMap(m => ({ ...m, [w.id]: e.target.value }))}
                    />
                    <div className="flex gap-1">
                      <Button size="sm" className="flex-1 text-[10px]" onClick={() => processWithdrawal(w.id, "approved")}>
                        <CheckCircle size={10} className="mr-1" /> Mark Paid
                      </Button>
                      <Button size="sm" variant="destructive" className="flex-1 text-[10px]" onClick={() => processWithdrawal(w.id, "rejected")}>
                        <XCircle size={10} className="mr-1" /> Reject
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            ))}
          </TabsContent>

          {/* PLANS TAB */}
          <TabsContent value="plans" className="space-y-3 mt-4">
            <h3 className="font-bold text-sm">Subscription Plans</h3>
            <Card className="p-3 space-y-2">
              <Input placeholder="Plan name (e.g. Premium)" value={planName} onChange={e => setPlanName(e.target.value)} />
              <div className="flex gap-2">
                <Input type="number" placeholder="Price NGN" value={planPrice} onChange={e => setPlanPrice(e.target.value)} />
                <select className="border rounded-md px-2 text-sm bg-background" value={planInterval} onChange={e => setPlanInterval(e.target.value)}>
                  <option value="monthly">Monthly</option>
                  <option value="annually">Annually</option>
                  <option value="weekly">Weekly</option>
                </select>
              </div>
              <Textarea placeholder="Features (one per line)" rows={3} value={planFeatures} onChange={e => setPlanFeatures(e.target.value)} />
              <Button onClick={createPlan} className="w-full">Create Plan</Button>
            </Card>
            {plans.map(p => (
              <Card key={p.id} className="p-3">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-bold text-sm">{p.name}</p>
                    <p className="text-xs text-primary font-bold">₦{Number(p.price_ngn).toLocaleString()}/{p.interval}</p>
                    {Array.isArray(p.features) && p.features.length > 0 && (
                      <ul className="text-[10px] text-muted-foreground mt-1 list-disc pl-3">
                        {p.features.map((f: string, i: number) => <li key={i}>{f}</li>)}
                      </ul>
                    )}
                    <Badge className={`text-[7px] mt-1 ${p.is_active ? "bg-primary/10 text-primary" : "bg-muted"}`}>
                      {p.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <div className="flex flex-col gap-1">
                    <Button size="sm" variant="outline" className="text-[10px]" onClick={() => togglePlanActive(p.id, p.is_active)}>
                      {p.is_active ? "Disable" : "Enable"}
                    </Button>
                    <Button size="sm" variant="destructive" className="text-[10px]" onClick={() => deletePlan(p.id)}>
                      <Trash2 size={10} />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </TabsContent>

          {/* FUND TAB */}
          <TabsContent value="fund" className="space-y-4 mt-4">
            <h3 className="font-bold text-sm">Fund User Credits</h3>
            <div className="space-y-2">
              <Label className="text-xs">Select User</Label>
              <select className="w-full border rounded-md p-2 text-sm bg-background" value={fundUserId} onChange={(e) => setFundUserId(e.target.value)}>
                <option value="">Choose user</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>{u.username || u.id} (Balance: {u.credit_balance})</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Amount</Label>
              <Input type="number" placeholder="10" value={fundAmount} onChange={(e) => setFundAmount(e.target.value)} />
            </div>
            <Button onClick={fundUser} className="w-full">Fund User</Button>
          </TabsContent>

          {/* TEMPLATES TAB */}
          <TabsContent value="templates" className="space-y-4 mt-4">
            <h3 className="font-bold text-sm">Promotion Templates</h3>
            <div className="space-y-2">
              <Input placeholder="Template title" value={tplTitle} onChange={e => setTplTitle(e.target.value)} />
              <select className="w-full border rounded-md p-2 text-sm bg-background" value={tplCategory} onChange={e => setTplCategory(e.target.value)}>
                <option>Product Sales</option>
                <option>Discount Offers</option>
                <option>Urgent Promos</option>
                <option>Event Announcements</option>
              </select>
              <Textarea placeholder="Template content..." value={tplContent} onChange={e => setTplContent(e.target.value)} rows={4} />
              <Button onClick={createTemplate} className="w-full">Create Template</Button>
            </div>
            <h3 className="font-bold text-sm mt-4">Existing Templates ({templates.length})</h3>
            {templates.map(t => (
              <Card key={t.id} className="p-3">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-bold text-xs">{t.title}</p>
                    <Badge variant="secondary" className="text-[8px]">{t.category}</Badge>
                  </div>
                  <Button size="sm" variant="destructive" onClick={() => deleteTemplate(t.id)}><Trash2 size={12} /></Button>
                </div>
              </Card>
            ))}
          </TabsContent>

          {/* SLIDERS TAB */}
          <TabsContent value="sliders" className="space-y-4 mt-4">
            <h3 className="font-bold text-sm">Create Slider</h3>
            <div className="space-y-2">
              <Input placeholder="Slider title" value={sliderTitle} onChange={(e) => setSliderTitle(e.target.value)} />
              <Textarea placeholder="Description" value={sliderDesc} onChange={(e) => setSliderDesc(e.target.value)} rows={2} />
              <div className="flex gap-2">
                <Button type="button" size="sm" variant={sliderImageMode === "upload" ? "default" : "outline"} onClick={() => setSliderImageMode("upload")}>
                  <Upload size={14} className="mr-1" /> Upload
                </Button>
                <Button type="button" size="sm" variant={sliderImageMode === "url" ? "default" : "outline"} onClick={() => setSliderImageMode("url")}>
                  <Link size={14} className="mr-1" /> URL
                </Button>
              </div>
              {sliderImageMode === "upload" ? (
                <Input type="file" accept="image/*" onChange={(e) => setSliderFile(e.target.files?.[0] || null)} />
              ) : (
                <Input placeholder="Image URL" value={sliderImage} onChange={(e) => setSliderImage(e.target.value)} />
              )}
              <Input placeholder="Link (optional)" value={sliderLink} onChange={(e) => setSliderLink(e.target.value)} />
              <Input type="number" placeholder="Duration (days)" value={sliderDays} onChange={(e) => setSliderDays(e.target.value)} />
              <Button onClick={createSlider} className="w-full">Create Slider</Button>
            </div>
            <h3 className="font-bold text-sm mt-4">Active Sliders</h3>
            {sliders.map((s) => (
              <Card key={s.id} className="p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {s.image_url && <img src={s.image_url} alt={s.title} className="w-12 h-8 rounded object-cover" />}
                    <p className="font-semibold text-xs">{s.title}</p>
                  </div>
                  <Button size="sm" variant="destructive" onClick={() => deleteSlider(s.id)}><Trash2 size={12} /></Button>
                </div>
              </Card>
            ))}
          </TabsContent>

          {/* NOTIFY TAB */}
          <TabsContent value="notify" className="space-y-4 mt-4">
            <h3 className="font-bold text-sm">Send Notification to All Users</h3>
            <div className="space-y-2">
              <Input placeholder="Notification title" value={notifTitle} onChange={(e) => setNotifTitle(e.target.value)} />
              <Textarea placeholder="Message" value={notifMessage} onChange={(e) => setNotifMessage(e.target.value)} rows={3} />
              <select className="w-full border rounded-md p-2 text-sm bg-background" value={notifType} onChange={(e) => setNotifType(e.target.value)}>
                <option value="general">General</option>
                <option value="promotion">Promotion</option>
                <option value="system">System</option>
              </select>
              <Button onClick={sendNotification} className="w-full">📢 Send to All Users</Button>
            </div>
          </TabsContent>

          {/* SETTINGS TAB */}
          <TabsContent value="settings" className="space-y-4 mt-4">
            <h3 className="font-bold text-sm">🎨 Site Template</h3>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "lagos-gold", label: "Lagos Gold", colors: "from-[hsl(142,71%,35%)] to-[hsl(43,96%,56%)]", desc: "Gold & Green" },
                { id: "naija-pride", label: "Naija Pride", colors: "from-[hsl(120,60%,30%)] via-white to-[hsl(120,60%,30%)]", desc: "Green-White-Green" },
                { id: "midnight-dark", label: "Midnight Dark", colors: "from-[hsl(250,80%,65%)] to-[hsl(43,96%,56%)]", desc: "Purple & Gold" },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => updateSetting("site_theme", t.id)}
                  className={`rounded-xl border-2 p-3 text-center transition-all ${
                    (settings["site_theme"] || "lagos-gold") === t.id ? "border-primary ring-2 ring-primary/30 shadow-lg" : "border-border hover:border-primary/50"
                  }`}
                >
                  <div className={`h-8 rounded-lg bg-gradient-to-r ${t.colors} mb-2`} />
                  <p className="font-bold text-[10px]">{t.label}</p>
                </button>
              ))}
            </div>

            <h3 className="font-bold text-sm mt-6">💰 Marketplace Settings</h3>
            {[
              { key: "commission_percent", label: "Commission %", default: "10" },
              { key: "escrow_auto_release_hours", label: "Auto-Release Hours", default: "48" },
              { key: "featured_promoter_cost", label: "Featured Promoter Cost (credits)", default: "10" },
              { key: "daily_login_credits", label: "Daily Login Credits", default: "1" },
            ].map(({ key, label, default: def }) => (
              <div key={key} className="flex items-center gap-2">
                <Label className="text-xs flex-1">{label}</Label>
                <Input className="w-20 text-center text-sm" value={settings[key] ?? def} onChange={(e) => setSettings((prev) => ({ ...prev, [key]: e.target.value }))} />
                <Button size="sm" variant="outline" onClick={() => updateSetting(key, settings[key] ?? def)}>Save</Button>
              </div>
            ))}

            <h3 className="font-bold text-sm mt-6">📢 GGD Ad Network</h3>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Label className="text-xs flex-1">GGD API Key</Label>
                <Input className="w-40 text-xs" type="password" placeholder="Enter API key" value={settings["ggd_api_key"] ?? ""} onChange={(e) => setSettings((prev) => ({ ...prev, ggd_api_key: e.target.value }))} />
                <Button size="sm" variant="outline" onClick={() => updateSetting("ggd_api_key", settings["ggd_api_key"] ?? "")}>Save</Button>
              </div>
              <div className="flex items-center gap-2">
                <Label className="text-xs flex-1">Auto-Approve Ads</Label>
                <Button size="sm" variant={settings["ad_auto_approve"] === "true" ? "default" : "outline"} onClick={() => updateSetting("ad_auto_approve", settings["ad_auto_approve"] === "true" ? "false" : "true")} className="text-xs">
                  {settings["ad_auto_approve"] === "true" ? "ON ✅" : "OFF"}
                </Button>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminDashboard;
