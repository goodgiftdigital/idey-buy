import { useNavigate } from "react-router-dom";
import { Bell, Wallet, MessageCircle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Badge } from "@/components/ui/badge";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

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
    <header className="sticky top-0 z-50 bg-primary text-primary-foreground">
      <div className="flex items-center justify-between px-4 py-3">
        <button onClick={() => navigate("/")} className="flex items-center gap-2">
          <MessageCircle size={22} />
          <span className="font-bold text-sm">I Dey Buy WhatsApp</span>
        </button>

        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/wallet")} className="flex items-center gap-1 bg-primary-foreground/20 rounded-full px-3 py-1">
            <Wallet size={14} />
            <span className="text-xs font-bold">{creditBalance}</span>
          </button>

          <button onClick={() => navigate("/notifications")} className="relative">
            <Bell size={20} />
            {unreadNotifs > 0 && (
              <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-[8px] rounded-full h-4 w-4 flex items-center justify-center">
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
