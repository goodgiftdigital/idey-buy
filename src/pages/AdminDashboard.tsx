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
import { ArrowLeft, Users, Settings, Image, Bell, Shield, Wallet } from "lucide-react";

const AdminDashboard = () => {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState<any[]>([]);
  const [listings, setListings] = useState<any[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [sliders, setSliders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Notification form
  const [notifTitle, setNotifTitle] = useState("");
  const [notifMessage, setNotifMessage] = useState("");
  const [notifType, setNotifType] = useState("general");

  // Slider form
  const [sliderTitle, setSliderTitle] = useState("");
  const [sliderDesc, setSliderDesc] = useState("");
  const [sliderImage, setSliderImage] = useState("");
  const [sliderLink, setSliderLink] = useState("");
  const [sliderDays, setSliderDays] = useState("7");

  // Fund user form
  const [fundUserId, setFundUserId] = useState("");
  const [fundAmount, setFundAmount] = useState("");

  useEffect(() => {
    if (!user || !isAdmin) { navigate("/"); return; }
    const fetch = async () => {
      const [{ data: u }, { data: l }, { data: s }, { data: sl }] = await Promise.all([
        supabase.from("profiles").select("*").order("created_at", { ascending: false }),
        supabase.from("group_listings").select("*, categories(name), profiles!group_listings_owner_id_fkey(username)").order("created_at", { ascending: false }),
        supabase.from("admin_settings").select("*"),
        supabase.from("sliders").select("*").order("sort_order"),
      ]);
      setUsers(u || []);
      setListings(l || []);
      const settingsMap: Record<string, string> = {};
      s?.forEach((item) => { settingsMap[item.key] = item.value; });
      setSettings(settingsMap);
      setSliders(sl || []);
      setLoading(false);
    };
    fetch();
  }, [user, isAdmin]);

  const updateSetting = async (key: string, value: string) => {
    await supabase.from("admin_settings").update({ value }).eq("key", key);
    setSettings((prev) => ({ ...prev, [key]: value }));
    toast({ title: "Setting updated ✅" });
  };

  const sendNotification = async () => {
    if (!notifTitle || !notifMessage) return;
    // Send to all users
    const inserts = users.map((u) => ({
      user_id: u.id, title: notifTitle, message: notifMessage, type: notifType,
    }));
    await supabase.from("notifications").insert(inserts);
    toast({ title: "Notification sent to all users! 📢" });
    setNotifTitle(""); setNotifMessage("");
  };

  const createSlider = async () => {
    if (!sliderTitle || !sliderImage || !user) return;
    const expires = new Date();
    expires.setDate(expires.getDate() + parseInt(sliderDays));
    await supabase.from("sliders").insert({
      created_by: user.id, title: sliderTitle, description: sliderDesc,
      image_url: sliderImage, link: sliderLink, is_admin_created: true,
      expires_at: expires.toISOString(),
    });
    toast({ title: "Slider created! 🖼️" });
    setSliderTitle(""); setSliderDesc(""); setSliderImage(""); setSliderLink("");
    const { data } = await supabase.from("sliders").select("*").order("sort_order");
    setSliders(data || []);
  };

  const fundUser = async () => {
    if (!fundUserId || !fundAmount) return;
    const amount = parseInt(fundAmount);
    const targetUser = users.find((u) => u.id === fundUserId);
    if (!targetUser) { toast({ title: "User not found", variant: "destructive" }); return; }

    await supabase.from("profiles").update({ credit_balance: targetUser.credit_balance + amount }).eq("id", fundUserId);
    await supabase.from("credit_transactions").insert({
      user_id: fundUserId, amount, type: "fund", description: "Admin funding",
    });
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
    await supabase.from("user_roles").insert({ user_id: userId, role: "admin" as any });
    toast({ title: "User promoted to admin! 🛡️" });
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  return (
    <div className="min-h-screen bg-background pb-4">
      <div className="bg-primary text-primary-foreground px-4 py-3 flex items-center gap-3 sticky top-0 z-50">
        <button onClick={() => navigate("/")}><ArrowLeft size={20} /></button>
        <Shield size={20} />
        <span className="font-bold">Admin Dashboard</span>
      </div>

      <div className="p-4">
        <div className="grid grid-cols-3 gap-2 mb-4">
          <Card className="p-3 text-center">
            <p className="text-xs text-muted-foreground">Users</p>
            <p className="text-xl font-bold">{users.length}</p>
          </Card>
          <Card className="p-3 text-center">
            <p className="text-xs text-muted-foreground">Listings</p>
            <p className="text-xl font-bold">{listings.length}</p>
          </Card>
          <Card className="p-3 text-center">
            <p className="text-xs text-muted-foreground">Sliders</p>
            <p className="text-xl font-bold">{sliders.length}</p>
          </Card>
        </div>

        <Tabs defaultValue="users" className="w-full">
          <TabsList className="grid grid-cols-5 w-full">
            <TabsTrigger value="users" className="text-xs"><Users size={12} /></TabsTrigger>
            <TabsTrigger value="fund" className="text-xs"><Wallet size={12} /></TabsTrigger>
            <TabsTrigger value="sliders" className="text-xs"><Image size={12} /></TabsTrigger>
            <TabsTrigger value="notify" className="text-xs"><Bell size={12} /></TabsTrigger>
            <TabsTrigger value="settings" className="text-xs"><Settings size={12} /></TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="space-y-2 mt-4">
            <h3 className="font-bold text-sm">All Users</h3>
            {users.map((u) => (
              <Card key={u.id} className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm">{u.username || "No username"}</p>
                    <p className="text-xs text-muted-foreground">Credits: {u.credit_balance}</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => makeAdmin(u.id)} className="text-xs">
                    Make Admin
                  </Button>
                </div>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="fund" className="space-y-4 mt-4">
            <h3 className="font-bold text-sm">Fund User Credits</h3>
            <div className="space-y-2">
              <Label className="text-xs">Select User</Label>
              <select
                className="w-full border rounded-md p-2 text-sm bg-background"
                value={fundUserId}
                onChange={(e) => setFundUserId(e.target.value)}
              >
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

          <TabsContent value="sliders" className="space-y-4 mt-4">
            <h3 className="font-bold text-sm">Create Slider</h3>
            <div className="space-y-2">
              <Input placeholder="Slider title" value={sliderTitle} onChange={(e) => setSliderTitle(e.target.value)} />
              <Textarea placeholder="Description" value={sliderDesc} onChange={(e) => setSliderDesc(e.target.value)} rows={2} />
              <Input placeholder="Image URL" value={sliderImage} onChange={(e) => setSliderImage(e.target.value)} />
              <Input placeholder="Link (optional)" value={sliderLink} onChange={(e) => setSliderLink(e.target.value)} />
              <Input type="number" placeholder="Duration (days)" value={sliderDays} onChange={(e) => setSliderDays(e.target.value)} />
              <Button onClick={createSlider} className="w-full">Create Slider</Button>
            </div>

            <h3 className="font-bold text-sm mt-4">Active Sliders</h3>
            {sliders.map((s) => (
              <Card key={s.id} className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-xs">{s.title}</p>
                    <p className="text-[10px] text-muted-foreground">{s.is_admin_created ? "Admin" : "User"}</p>
                  </div>
                  <Button size="sm" variant="destructive" onClick={() => deleteSlider(s.id)} className="text-xs">Delete</Button>
                </div>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="notify" className="space-y-4 mt-4">
            <h3 className="font-bold text-sm">Send Notification to All Users</h3>
            <div className="space-y-2">
              <Input placeholder="Notification title" value={notifTitle} onChange={(e) => setNotifTitle(e.target.value)} />
              <Textarea placeholder="Message" value={notifMessage} onChange={(e) => setNotifMessage(e.target.value)} rows={3} />
              <select
                className="w-full border rounded-md p-2 text-sm bg-background"
                value={notifType}
                onChange={(e) => setNotifType(e.target.value)}
              >
                <option value="general">General</option>
                <option value="promotion">Promotion</option>
                <option value="system">System</option>
              </select>
              <Button onClick={sendNotification} className="w-full">📢 Send to All Users</Button>
            </div>
          </TabsContent>

          <TabsContent value="settings" className="space-y-4 mt-4">
            <h3 className="font-bold text-sm">Platform Settings</h3>
            {Object.entries(settings).map(([key, value]) => (
              <div key={key} className="flex items-center gap-2">
                <Label className="text-xs flex-1 capitalize">{key.replace(/_/g, " ")}</Label>
                <Input
                  className="w-20 text-center"
                  value={value}
                  onChange={(e) => setSettings((prev) => ({ ...prev, [key]: e.target.value }))}
                />
                <Button size="sm" variant="outline" onClick={() => updateSetting(key, settings[key])}>Save</Button>
              </div>
            ))}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminDashboard;
