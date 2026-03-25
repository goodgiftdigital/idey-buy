import { useNavigate } from "react-router-dom";
import { Bell, Wallet } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import logo from "@/assets/logo.jpg";

const TopBar = () => {
  const navigate = useNavigate();
  const { user, creditBalance } = useAuth();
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
              <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-[8px] rounded-full h-4 w-4 flex items-center justify-center font-bold">
                {unreadNotifs}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};

export default TopBar;
