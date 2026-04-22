import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import ThemedTopBar from "@/components/themed/ThemedTopBar";
import ThemedBottomNav from "@/components/themed/ThemedBottomNav";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Wallet, TrendingUp, TrendingDown, Gift, Share2, LogIn } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import SEO from "@/components/SEO";

const WalletPage = () => {
  const { user, creditBalance } = useAuth();
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { navigate("/auth"); return; }
    supabase.from("credit_transactions").select("*").eq("user_id", user.id)
      .order("created_at", { ascending: false }).limit(50)
      .then(({ data }) => { setTransactions(data || []); setLoading(false); });
  }, [user]);

  const getIcon = (type: string) => {
    switch (type) {
      case "fund": return <TrendingUp size={16} className="text-primary" />;
      case "spend": return <TrendingDown size={16} className="text-destructive" />;
      case "daily_login": return <LogIn size={16} className="text-primary" />;
      case "share": return <Share2 size={16} className="text-primary" />;
      case "earn": return <Gift size={16} className="text-primary" />;
      default: return <Wallet size={16} />;
    }
  };

  return (
    <>
      <SEO title={`Wallet & Credits – I Dey Buy WhatsApp`} description={`Manage your credit balance, top-ups and transactions on I Dey Buy WhatsApp.`} />
      <div className="min-h-screen bg-background pb-20">
      <ThemedTopBar />
      <div className="p-4 space-y-4">
        <Card className="p-6 bg-gradient-to-r from-primary to-primary/80 text-primary-foreground">
          <div className="flex items-center gap-3">
            <Wallet size={32} />
            <div>
              <p className="text-sm opacity-80">Credit Balance</p>
              <p className="text-3xl font-bold">{creditBalance}</p>
            </div>
          </div>
          <p className="text-xs mt-3 opacity-70">Contact admin to fund your wallet</p>
          <Button
            variant="secondary"
            size="sm"
            className="mt-2"
            onClick={() => window.open("https://wa.me/2348139044595?text=Hi! I want to fund my I Dey Buy WhatsApp wallet. My email: " + user?.email, "_blank")}
          >
            Fund Wallet via WhatsApp
          </Button>
        </Card>

        <div className="grid grid-cols-3 gap-2">
          <Card className="p-3 text-center">
            <p className="text-xs text-muted-foreground">Earned</p>
            <p className="font-bold text-primary">
              {transactions.filter((t) => t.amount > 0).reduce((sum, t) => sum + t.amount, 0)}
            </p>
          </Card>
          <Card className="p-3 text-center">
            <p className="text-xs text-muted-foreground">Spent</p>
            <p className="font-bold text-destructive">
              {Math.abs(transactions.filter((t) => t.amount < 0).reduce((sum, t) => sum + t.amount, 0))}
            </p>
          </Card>
          <Card className="p-3 text-center">
            <p className="text-xs text-muted-foreground">Balance</p>
            <p className="font-bold">{creditBalance}</p>
          </Card>
        </div>

        <h2 className="font-bold text-sm">Transaction History</h2>
        {loading ? <p className="text-muted-foreground text-sm">Loading...</p> : (
          <div className="space-y-2">
            {transactions.length === 0 ? (
              <p className="text-center text-muted-foreground text-sm py-8">No transactions yet</p>
            ) : (
              transactions.map((t) => (
                <div key={t.id} className="flex items-center gap-3 bg-card border rounded-lg p-3">
                  {getIcon(t.type)}
                  <div className="flex-1">
                    <p className="text-sm">{t.description}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {formatDistanceToNow(new Date(t.created_at), { addSuffix: true })}
                    </p>
                  </div>
                  <span className={`font-bold text-sm ${t.amount > 0 ? "text-primary" : "text-destructive"}`}>
                    {t.amount > 0 ? "+" : ""}{t.amount}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
      <ThemedBottomNav />
    </div>
    </>
  );
};

export default WalletPage;
