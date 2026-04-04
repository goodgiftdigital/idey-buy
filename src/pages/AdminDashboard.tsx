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
import { ArrowLeft, Users, Settings, Image, Bell, Shield, Wallet, FolderPlus, Upload, Link, Search, Trash2, ShieldOff, Palette, Megaphone, CheckCircle, XCircle, Clock } from "lucide-react";

const AdminDashboard = () => {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState<any[]>([]);
  const [listings, setListings] = useState<any[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [sliders, setSliders] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [userRoles, setUserRoles] = useState<any[]>([]);
  const [platformAds, setPlatformAds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userSearch, setUserSearch] = useState("");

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

  useEffect(() => {
    if (!user || !isAdmin) { navigate("/"); return; }
    const load = async () => {
      const [{ data: u }, { data: l }, { data: s }, { data: sl }, { data: cats }, { data: roles }, { data: pAds }] = await Promise.all([
        supabase.from("profiles").select("*").order("created_at", { ascending: false }),
        supabase.from("group_listings").select("*, categories(name), profiles!group_listings_owner_id_fkey(username)").order("created_at", { ascending: false }),
        supabase.from("admin_settings").select("*"),
        supabase.from("sliders").select("*").order("sort_order"),
        supabase.from("categories").select("*").order("name"),
        supabase.from("user_roles").select("*"),
        supabase.from("platform_ads").select("*").order("created_at", { ascending: false }),
      ]);
      setUsers(u || []);
      setListings(l || []);
      const settingsMap: Record<string, string> = {};
      s?.forEach((item) => { settingsMap[item.key] = item.value; });
      setSettings(settingsMap);
      setSliders(sl || []);
      setCategories(cats || []);
      setUserRoles(roles || []);
      setPlatformAds(pAds || []);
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
    const inserts = users.map((u) => ({
      user_id: u.id, title: notifTitle, message: notifMessage, type: notifType,
    }));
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
    await supabase.from("sliders").insert({
      created_by: user.id, title: sliderTitle, description: sliderDesc,
      image_url: imageUrl, link: sliderLink, is_admin_created: true,
      expires_at: expires.toISOString(),
    });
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
    await supabase.from("notifications").insert({
      user_id: fundUserId, title: "💰 Credits Added!", message: `Admin added ${amount} credits to your wallet.`, type: "credit",
    });
    setUsers((prev) => prev.map((u) => u.id === fundUserId ? { ...u, credit_balance: u.credit_balance + amount } : u));
    toast({ title: `Funded ${amount} credits to ${targetUser.username}! ✅` });
    setFundUserId(""); setFundAmount("");
  };

  const deleteSlider = async (id: string) => {
    await supabase.from("sliders").delete().eq("id", id);
    setSliders((prev) => prev.filter((s) => s.id !== id));
    toast({ title: "Slider deleted" });
  };

  const toggleListing = async (id: string, status: string) => {
    const newStatus = status === "active" ? "expired" : "active";
    await supabase.from("group_listings").update({ status: newStatus }).eq("id", id);
    setListings((prev) => prev.map((l) => l.id === id ? { ...l, status: newStatus } : l));
    toast({ title: `Listing ${newStatus}` });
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

  const approveAd = async (adId: string) => {
    await supabase.from("platform_ads").update({ status: "active", published_at: new Date().toISOString(), expires_at: new Date(Date.now() + (platformAds.find(a => a.id === adId)?.duration_days || 7) * 86400000).toISOString() }).eq("id", adId);
    await supabase.functions.invoke("publish-ad", { body: { action: "publish", ad_id: adId } });
    setPlatformAds(prev => prev.map(a => a.id === adId ? { ...a, status: "active" } : a));
    toast({ title: "Ad approved & published! ✅" });
  };

  const rejectAd = async (adId: string) => {
    await supabase.from("platform_ads").update({ status: "rejected" }).eq("id", adId);
    setPlatformAds(prev => prev.map(a => a.id === adId ? { ...a, status: "rejected" } : a));
    toast({ title: "Ad rejected" });
  };

  const deleteAd = async (adId: string) => {
    await supabase.from("platform_ads").delete().eq("id", adId);
    setPlatformAds(prev => prev.filter(a => a.id !== adId));
    toast({ title: "Ad deleted" });
  };
  const filteredUsers = users.filter((u) =>
    !userSearch || (u.username || "").toLowerCase().includes(userSearch.toLowerCase()) || u.id.includes(userSearch)
  );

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
            <p className="text-xs text-muted-foreground">Listings</p>
            <p className="text-lg font-bold">{listings.length}</p>
          </Card>
          <Card className="p-3 text-center">
            <p className="text-xs text-muted-foreground">Sliders</p>
            <p className="text-lg font-bold">{sliders.length}</p>
          </Card>
          <Card className="p-3 text-center">
            <p className="text-xs text-muted-foreground">Categories</p>
            <p className="text-lg font-bold">{categories.length}</p>
          </Card>
        </div>

        <Tabs defaultValue="users" className="w-full">
          <TabsList className="grid grid-cols-7 w-full">
            <TabsTrigger value="users" className="text-xs"><Users size={12} /></TabsTrigger>
            <TabsTrigger value="fund" className="text-xs"><Wallet size={12} /></TabsTrigger>
            <TabsTrigger value="cats" className="text-xs"><FolderPlus size={12} /></TabsTrigger>
            <TabsTrigger value="sliders" className="text-xs"><Image size={12} /></TabsTrigger>
            <TabsTrigger value="ads" className="text-xs"><Megaphone size={12} /></TabsTrigger>
            <TabsTrigger value="notify" className="text-xs"><Bell size={12} /></TabsTrigger>
            <TabsTrigger value="settings" className="text-xs"><Settings size={12} /></TabsTrigger>
          </TabsList>

          {/* USERS TAB */}
          <TabsContent value="users" className="space-y-2 mt-4">
            <h3 className="font-bold text-sm">All Users</h3>
            <div className="relative mb-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
              <Input placeholder="Search users..." value={userSearch} onChange={(e) => setUserSearch(e.target.value)} className="pl-9 text-sm" />
            </div>
            {filteredUsers.map((u) => (
              <Card key={u.id} className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm">{u.username || "No username"}</p>
                    <p className="text-xs text-muted-foreground">Credits: {u.credit_balance}</p>
                    {isUserAdmin(u.id) && <Badge className="text-[8px] bg-accent text-accent-foreground">Admin</Badge>}
                  </div>
                  <div className="flex gap-1">
                    {isUserAdmin(u.id) ? (
                      <Button size="sm" variant="destructive" onClick={() => removeAdmin(u.id)} className="text-xs">
                        <ShieldOff size={12} />
                      </Button>
                    ) : (
                      <Button size="sm" variant="outline" onClick={() => makeAdmin(u.id)} className="text-xs">
                        <Shield size={12} />
                      </Button>
                    )}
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

            <h3 className="font-bold text-sm mt-6">All Listings</h3>
            {listings.map((l) => (
              <Card key={l.id} className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-xs">{l.title}</p>
                    <p className="text-[10px] text-muted-foreground">
                      by {l.profiles?.username} • {l.categories?.name} • <Badge variant={l.status === "active" ? "default" : "destructive"} className="text-[8px]">{l.status}</Badge>
                    </p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => toggleListing(l.id, l.status)} className="text-[10px]">
                    {l.status === "active" ? "Disable" : "Enable"}
                  </Button>
                </div>
              </Card>
            ))}
          </TabsContent>

          {/* CATEGORIES TAB */}
          <TabsContent value="cats" className="space-y-4 mt-4">
            <h3 className="font-bold text-sm">Manage Categories</h3>
            <div className="space-y-2">
              <Input placeholder="Category name *" value={catName} onChange={(e) => setCatName(e.target.value)} />
              <Input placeholder="Icon emoji (e.g. 💼)" value={catIcon} onChange={(e) => setCatIcon(e.target.value)} />
              <Input placeholder="Description (optional)" value={catDesc} onChange={(e) => setCatDesc(e.target.value)} />
              <Button onClick={createCategory} className="w-full">Create Category</Button>
            </div>

            <h3 className="font-bold text-sm mt-4">Existing Categories</h3>
            {categories.map((c) => (
              <Card key={c.id} className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm">{c.icon} {c.name}</p>
                    {c.description && <p className="text-xs text-muted-foreground">{c.description}</p>}
                  </div>
                  <Button size="sm" variant="destructive" onClick={() => deleteCategory(c.id)}>
                    <Trash2 size={12} />
                  </Button>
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
                    <div>
                      <p className="font-semibold text-xs">{s.title}</p>
                      <p className="text-[10px] text-muted-foreground">{s.is_admin_created ? "Admin" : "User"}</p>
                    </div>
                  </div>
                  <Button size="sm" variant="destructive" onClick={() => deleteSlider(s.id)} className="text-xs">
                    <Trash2 size={12} />
                  </Button>
                </div>
              </Card>
            ))}
          </TabsContent>

          {/* ADS TAB */}
          <TabsContent value="ads" className="space-y-3 mt-4">
            <h3 className="font-bold text-sm">Manage Adverts ({platformAds.length})</h3>
            <div className="flex gap-2 mb-2">
              <Badge variant="outline" className="text-[9px]">Pending: {platformAds.filter(a => a.status === "pending").length}</Badge>
              <Badge variant="outline" className="text-[9px]">Active: {platformAds.filter(a => a.status === "active").length}</Badge>
            </div>
            {platformAds.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No ads submitted yet</p>
            ) : platformAds.map((ad) => (
              <Card key={ad.id} className="p-3">
                <div className="flex items-start gap-2">
                  {ad.image_url && <img src={ad.image_url} alt="" className="w-12 h-10 rounded object-cover shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-xs line-clamp-1">{ad.title}</p>
                    <p className="text-[9px] text-muted-foreground line-clamp-1">{ad.target_url}</p>
                    <div className="flex items-center gap-1 mt-0.5">
                      <Badge className={`text-[7px] ${ad.status === "active" ? "bg-primary/10 text-primary" : ad.status === "pending" ? "bg-accent/10 text-accent" : "bg-destructive/10 text-destructive"}`}>
                        {ad.status}
                      </Badge>
                      <span className="text-[8px] text-muted-foreground">{ad.duration_days}d • {ad.credit_cost}cr</span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-1 mt-2">
                  {ad.status === "pending" && (
                    <>
                      <Button size="sm" className="text-[10px] flex-1" onClick={() => approveAd(ad.id)}>
                        <CheckCircle size={10} className="mr-0.5" /> Approve
                      </Button>
                      <Button size="sm" variant="destructive" className="text-[10px] flex-1" onClick={() => rejectAd(ad.id)}>
                        <XCircle size={10} className="mr-0.5" /> Reject
                      </Button>
                    </>
                  )}
                  <Button size="sm" variant="outline" className="text-[10px]" onClick={() => deleteAd(ad.id)}>
                    <Trash2 size={10} />
                  </Button>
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
                    (settings["site_theme"] || "lagos-gold") === t.id
                      ? "border-primary ring-2 ring-primary/30 shadow-lg"
                      : "border-border hover:border-primary/50"
                  }`}
                >
                  <div className={`h-8 rounded-lg bg-gradient-to-r ${t.colors} mb-2`} />
                  <p className="font-bold text-[10px]">{t.label}</p>
                  <p className="text-[8px] text-muted-foreground">{t.desc}</p>
                </button>
              ))}
            </div>

            <h3 className="font-bold text-sm mt-6">📢 GGD Ad Network</h3>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Label className="text-xs flex-1">GGD API Key</Label>
                <Input
                  className="w-40 text-xs"
                  type="password"
                  placeholder="Enter API key"
                  value={settings["ggd_api_key"] ?? ""}
                  onChange={(e) => setSettings((prev) => ({ ...prev, ggd_api_key: e.target.value }))}
                />
                <Button size="sm" variant="outline" onClick={() => updateSetting("ggd_api_key", settings["ggd_api_key"] ?? "")}>Save</Button>
              </div>
              <div className="flex items-center gap-2">
                <Label className="text-xs flex-1">Auto-Approve Ads</Label>
                <Button
                  size="sm"
                  variant={settings["ad_auto_approve"] === "true" ? "default" : "outline"}
                  onClick={() => updateSetting("ad_auto_approve", settings["ad_auto_approve"] === "true" ? "false" : "true")}
                  className="text-xs"
                >
                  {settings["ad_auto_approve"] === "true" ? "ON ✅" : "OFF"}
                </Button>
              </div>
            </div>

            <h3 className="font-bold text-sm mt-6">Platform Settings</h3>
            {[
              { key: "listing_credit_cost", label: "Listing Credit Cost", default: "2" },
              { key: "feature_credit_cost", label: "Feature Credit Cost", default: "5" },
              { key: "feature_duration_days", label: "Feature Duration (days)", default: "7" },
              { key: "daily_login_credits", label: "Daily Login Credits", default: "1" },
              { key: "share_earn_credits", label: "Share Earn Credits", default: "1" },
              { key: "ad_credit_per_day", label: "Ad Credit/Day", default: "1" },
            ].map(({ key, label, default: def }) => (
              <div key={key} className="flex items-center gap-2">
                <Label className="text-xs flex-1">{label}</Label>
                <Input
                  className="w-20 text-center text-sm"
                  value={settings[key] ?? def}
                  onChange={(e) => setSettings((prev) => ({ ...prev, [key]: e.target.value }))}
                />
                <Button size="sm" variant="outline" onClick={() => updateSetting(key, settings[key] ?? def)}>Save</Button>
              </div>
            ))}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminDashboard;
