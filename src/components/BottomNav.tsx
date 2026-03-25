import { useLocation, useNavigate } from "react-router-dom";
import { Home, Search, PlusCircle, MessageCircle, User, Shield, Wrench } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Badge } from "@/components/ui/badge";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    const fetchUnread = async () => {
      const { count } = await supabase
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("is_read", false);
      setUnreadCount(count || 0);
    };
    fetchUnread();
    const channel = supabase
      .channel("nav-notifications")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` }, () => fetchUnread())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const navItems = [
    { path: "/home", icon: Home, label: "Home" },
    { path: "/explore", icon: Search, label: "Explore" },
    { path: "/create-listing", icon: PlusCircle, label: "Sell" },
    { path: "/tools", icon: Wrench, label: "Tools" },
    { path: "/chat", icon: MessageCircle, label: "Chat" },
    { path: "/profile", icon: User, label: "Profile" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50 shadow-[0_-2px_10px_rgba(0,0,0,0.05)]">
      <div className="flex justify-around items-center py-2 max-w-lg mx-auto">
        {navItems.map(({ path, icon: Icon, label }) => {
          const isActive = location.pathname === path || (path === "/home" && location.pathname === "/");
          return (
            <button
              key={path}
              onClick={() => navigate(path)}
              className={`flex flex-col items-center gap-0.5 px-1.5 py-1 relative transition-colors ${
                isActive ? "text-primary" : "text-muted-foreground"
              }`}
            >
              {label === "Sell" ? (
                <div className="w-10 h-10 -mt-5 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white shadow-lg">
                  <Icon size={20} />
                </div>
              ) : (
                <Icon size={18} />
              )}
              <span className="text-[9px]">{label}</span>
              {label === "Chat" && unreadCount > 0 && (
                <Badge className="absolute -top-1 -right-0.5 h-4 w-4 p-0 flex items-center justify-center text-[8px] bg-destructive">
                  {unreadCount}
                </Badge>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
