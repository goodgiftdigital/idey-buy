import { useNavigate } from "react-router-dom";
import { Bell, Wallet, Crown, Sparkles } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import logo from "@/assets/logo.jpg";

const ThemedTopBar = () => {
  const navigate = useNavigate();
  const { user, creditBalance } = useAuth();
  const { theme } = useTheme();
  const [unreadNotifs, setUnreadNotifs] = useState(0);

  useEffect(() => {
    if (!user) return;
    const fetch = async () => {
      const { count } = await supabase
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("is_read", false);
      setUnreadNotifs(count || 0);
    };
    fetch();
    const channel = supabase
      .channel("topbar-notifs")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` }, () => fetch())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user]);

  if (theme === "naija-pride") {
    return (
      <header className="sticky top-0 z-50 shadow-lg overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-[hsl(120,60%,30%)] via-[hsl(0,0%,98%)] to-[hsl(120,60%,30%)]" />
        <div className="bg-card border-b border-border">
          <div className="flex items-center justify-between px-4 py-3">
            <button onClick={() => navigate("/home")} className="flex items-center gap-2">
              <img src={logo} alt="Logo" className="w-9 h-9 rounded-full border-2 border-primary" />
              <div>
                <span className="font-extrabold text-sm text-foreground tracking-tight">I Dey Buy</span>
                <span className="block text-[8px] text-primary font-bold tracking-widest uppercase">Naija 🇳🇬</span>
              </div>
            </button>
            <div className="flex items-center gap-2">
              <button onClick={() => navigate("/wallet")} className="flex items-center gap-1.5 bg-primary text-primary-foreground rounded-lg px-3 py-1.5 font-bold text-xs">
                <Crown size={13} /> {creditBalance}
              </button>
              <button onClick={() => navigate("/notifications")} className="relative p-2 rounded-lg hover:bg-muted transition-colors">
                <Bell size={18} className="text-foreground" />
                {unreadNotifs > 0 && (
                  <span className="absolute top-0.5 right-0.5 bg-destructive text-destructive-foreground text-[8px] rounded-full h-4 w-4 flex items-center justify-center font-bold">{unreadNotifs}</span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>
    );
  }

  if (theme === "midnight-dark") {
    return (
      <header className="sticky top-0 z-50 bg-card/80 backdrop-blur-xl border-b border-border/50">
        <div className="flex items-center justify-between px-4 py-3">
          <button onClick={() => navigate("/home")} className="flex items-center gap-2.5">
            <div className="relative">
              <img src={logo} alt="Logo" className="w-9 h-9 rounded-xl" />
              <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-primary rounded-full border-2 border-card" />
            </div>
            <span className="font-bold text-sm bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">I Dey Buy</span>
          </button>
          <div className="flex items-center gap-2">
            <button onClick={() => navigate("/wallet")} className="flex items-center gap-1.5 bg-gradient-to-r from-primary/20 to-accent/20 border border-primary/30 text-foreground rounded-full px-3 py-1.5">
              <Sparkles size={12} className="text-accent" />
              <span className="text-xs font-bold">{creditBalance}</span>
            </button>
            <button onClick={() => navigate("/notifications")} className="relative p-2 rounded-full hover:bg-muted/50 transition-colors">
              <Bell size={18} />
              {unreadNotifs > 0 && (
                <span className="absolute top-0.5 right-0.5 bg-accent text-accent-foreground text-[8px] rounded-full h-4 w-4 flex items-center justify-center font-bold">{unreadNotifs}</span>
              )}
            </button>
          </div>
        </div>
      </header>
    );
  }

  // Lagos Gold (default)
  return (
    <header className="sticky top-0 z-50 bg-gradient-to-r from-primary to-primary/90 text-primary-foreground shadow-lg">
      <div className="flex items-center justify-between px-4 py-3">
        <button onClick={() => navigate("/home")} className="flex items-center gap-2">
          <img src={logo} alt="Logo" className="w-8 h-8 rounded-lg" />
          <span className="font-bold text-sm">I Dey Buy</span>
        </button>
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/wallet")} className="flex items-center gap-1 bg-accent/90 text-accent-foreground rounded-full px-3 py-1">
            <Wallet size={14} />
            <span className="text-xs font-bold">{creditBalance}</span>
          </button>
          <button onClick={() => navigate("/notifications")} className="relative">
            <Bell size={20} />
            {unreadNotifs > 0 && (
              <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-[8px] rounded-full h-4 w-4 flex items-center justify-center font-bold">{unreadNotifs}</span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};

export default ThemedTopBar;
