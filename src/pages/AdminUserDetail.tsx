import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "@/components/ui/use-toast";
import { ArrowLeft, Shield, ShieldOff, Wallet, Mail, Phone, Calendar, ShieldCheck, ExternalLink } from "lucide-react";
import SEO from "@/components/SEO";

const AdminUserDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [roles, setRoles] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [authUser, setAuthUser] = useState<any>(null);
  const [promoter, setPromoter] = useState<any>(null);
  const [fundAmount, setFundAmount] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !isAdmin) { navigate("/"); return; }
    if (!id) return;
    const load = async () => {
      const [{ data: p }, { data: r }, { data: tx }, { data: bk }, { data: pp }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
        supabase.from("user_roles").select("*").eq("user_id", id),
        supabase.from("credit_transactions").select("*").eq("user_id", id).order("created_at", { ascending: false }).limit(50),
        supabase.from("bookings").select("*, promoter_groups(group_name), promoter_profiles(brand_name)").eq("business_id", id).order("created_at", { ascending: false }),
        supabase.from("promoter_profiles").select("*").eq("user_id", id).maybeSingle(),
      ]);
      setProfile(p);
      setRoles(r || []);
      setTransactions(tx || []);
      setBookings(bk || []);
      setPromoter(pp);
      setLoading(false);
    };
    load();
  }, [id, user, isAdmin]);

  const isUserAdminRole = roles.some(r => r.role === "admin");

  const toggleAdmin = async () => {
    if (!id) return;
    if (isUserAdminRole) {
      if (id === user?.id) { toast({ title: "Cannot remove yourself", variant: "destructive" }); return; }
      await supabase.from("user_roles").delete().eq("user_id", id).eq("role", "admin" as any);
      setRoles(prev => prev.filter(r => r.role !== "admin"));
      toast({ title: "Admin role removed" });
    } else {
      await supabase.from("user_roles").insert({ user_id: id, role: "admin" as any });
      setRoles(prev => [...prev, { user_id: id, role: "admin" }]);
      toast({ title: "User promoted to admin 🛡️" });
    }
  };

  const fundUser = async () => {
    if (!id || !fundAmount || !profile) return;
    const amt = parseInt(fundAmount);
    if (!amt) return;
    await supabase.from("profiles").update({ credit_balance: profile.credit_balance + amt }).eq("id", id);
    await supabase.from("credit_transactions").insert({ user_id: id, amount: amt, type: "fund", description: "Admin funding" });
    await supabase.from("notifications").insert({ user_id: id, title: "💰 Credits Added", message: `Admin added ${amt} credits to your wallet.`, type: "credit" });
    setProfile({ ...profile, credit_balance: profile.credit_balance + amt });
    setFundAmount("");
    toast({ title: `Funded ${amt} credits ✅` });
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading user…</div>;
  if (!profile) return <div className="min-h-screen flex items-center justify-center">User not found</div>;

  const initials = (profile.username || profile.full_name || "U").slice(0, 2).toUpperCase();
  const totalSpent = transactions.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
  const totalEarned = transactions.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);

  return (
    <div className="min-h-screen bg-background pb-8">
      <SEO
        title={`${profile.username || "User"} – Admin Profile`}
        description={`Admin view of ${profile.username || "user"}'s profile, credits, bookings and roles on I Dey Buy WhatsApp.`}
      />
      <header className="bg-gradient-to-r from-primary to-accent text-white px-4 py-3 flex items-center gap-3 sticky top-0 z-50">
        <button onClick={() => navigate("/admin")} aria-label="Back to admin"><ArrowLeft size={20} /></button>
        <h1 className="font-bold text-base">User Details</h1>
      </header>

      <main className="p-4 space-y-4">
        {/* Profile header */}
        <Card className="p-4">
          <div className="flex items-start gap-4">
            <Avatar className="h-20 w-20 ring-2 ring-primary/20">
              <AvatarImage src={profile.avatar_url || undefined} alt={profile.username || "User avatar"} />
              <AvatarFallback className="text-xl bg-primary/10 text-primary">{initials}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-bold text-lg truncate">{profile.full_name || profile.username || "Unnamed"}</h2>
                {isUserAdminRole && <Badge className="bg-accent text-accent-foreground text-[10px]"><Shield size={10} className="mr-1" />Admin</Badge>}
                {profile.is_promoter && <Badge className="bg-primary/10 text-primary text-[10px]"><ShieldCheck size={10} className="mr-1" />Promoter</Badge>}
              </div>
              <p className="text-xs text-muted-foreground">@{profile.username || "—"}</p>
              <p className="text-[11px] text-muted-foreground mt-1 break-all">ID: {profile.id}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-4 text-xs">
            <div className="flex items-center gap-2"><Mail size={12} className="text-muted-foreground" /><span className="truncate">{profile.email || "—"}</span></div>
            <div className="flex items-center gap-2"><Phone size={12} className="text-muted-foreground" /><span>{profile.phone || "—"}</span></div>
            <div className="flex items-center gap-2"><Calendar size={12} className="text-muted-foreground" /><span>Joined {new Date(profile.created_at).toLocaleDateString()}</span></div>
            <div className="flex items-center gap-2"><Wallet size={12} className="text-muted-foreground" /><span>{profile.user_type}</span></div>
          </div>
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2">
          <Card className="p-3 text-center">
            <p className="text-[10px] text-muted-foreground">Credits</p>
            <p className="font-bold text-lg text-primary">{profile.credit_balance}</p>
          </Card>
          <Card className="p-3 text-center">
            <p className="text-[10px] text-muted-foreground">Wallet ₦</p>
            <p className="font-bold text-lg text-primary">{Number(profile.wallet_balance || 0).toLocaleString()}</p>
          </Card>
          <Card className="p-3 text-center">
            <p className="text-[10px] text-muted-foreground">Bookings</p>
            <p className="font-bold text-lg">{bookings.length}</p>
          </Card>
        </div>

        {/* Admin actions */}
        <Card className="p-4 space-y-3">
          <h3 className="font-bold text-sm">⚙️ Admin Actions</h3>
          <div className="flex gap-2">
            <Input type="number" placeholder="Credits to fund" value={fundAmount} onChange={e => setFundAmount(e.target.value)} className="text-sm" />
            <Button onClick={fundUser} size="sm">Fund</Button>
          </div>
          <Button onClick={toggleAdmin} variant={isUserAdminRole ? "destructive" : "outline"} className="w-full" size="sm">
            {isUserAdminRole ? <><ShieldOff size={14} className="mr-2" /> Remove Admin Role</> : <><Shield size={14} className="mr-2" /> Promote to Admin</>}
          </Button>
          {promoter && (
            <Button onClick={() => navigate(`/admin/promoter/${promoter.id}`)} variant="outline" className="w-full" size="sm">
              <ExternalLink size={14} className="mr-2" /> View Promoter Profile
            </Button>
          )}
        </Card>

        {/* Credit summary */}
        <Card className="p-4">
          <h3 className="font-bold text-sm mb-2">💳 Credit Activity</h3>
          <div className="grid grid-cols-2 gap-2 text-xs mb-3">
            <div className="bg-primary/5 p-2 rounded">
              <p className="text-muted-foreground text-[10px]">Total Earned</p>
              <p className="font-bold text-primary">+{totalEarned}</p>
            </div>
            <div className="bg-destructive/5 p-2 rounded">
              <p className="text-muted-foreground text-[10px]">Total Spent</p>
              <p className="font-bold text-destructive">-{totalSpent}</p>
            </div>
          </div>
          <div className="space-y-1 max-h-60 overflow-y-auto">
            {transactions.length === 0 && <p className="text-[11px] text-muted-foreground text-center py-3">No transactions yet</p>}
            {transactions.map(t => (
              <div key={t.id} className="flex justify-between items-center text-[11px] border-b border-border/50 py-1">
                <div>
                  <p className="font-medium">{t.description || t.type}</p>
                  <p className="text-[9px] text-muted-foreground">{new Date(t.created_at).toLocaleString()}</p>
                </div>
                <span className={t.amount > 0 ? "text-primary font-bold" : "text-destructive font-bold"}>
                  {t.amount > 0 ? "+" : ""}{t.amount}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Bookings */}
        <Card className="p-4">
          <h3 className="font-bold text-sm mb-2">📦 Bookings ({bookings.length})</h3>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {bookings.length === 0 && <p className="text-[11px] text-muted-foreground text-center py-3">No bookings yet</p>}
            {bookings.map(b => (
              <div key={b.id} className="border border-border rounded p-2 text-[11px]">
                <div className="flex justify-between">
                  <p className="font-medium">{b.promoter_groups?.group_name || "Group"}</p>
                  <p className="font-bold text-primary">₦{Number(b.amount).toLocaleString()}</p>
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-muted-foreground">→ {b.promoter_profiles?.brand_name}</span>
                  <Badge className="text-[8px]" variant="outline">{b.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </main>
    </div>
  );
};

export default AdminUserDetail;
