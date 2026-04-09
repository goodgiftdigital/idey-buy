import { useLocation, useNavigate } from "react-router-dom";
import { Home, Search, Briefcase, MessageCircle, User } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { Badge } from "@/components/ui/badge";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const ThemedBottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { theme } = useTheme();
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
    { path: "/promoters", icon: Search, label: "Explore" },
    { path: "/bookings", icon: Briefcase, label: "Bookings" },
    { path: "/chat", icon: MessageCircle, label: "Chat" },
    { path: "/profile", icon: User, label: "Profile" },
  ];

  const isActive = (path: string) => location.pathname === path || (path === "/home" && location.pathname === "/");

  if (theme === "naija-pride") {
    return (
      <nav className="fixed bottom-0 left-0 right-0 z-50">
        <div className="h-0.5 bg-gradient-to-r from-[hsl(120,60%,30%)] via-[hsl(0,0%,98%)] to-[hsl(120,60%,30%)]" />
        <div className="bg-card border-t border-border">
          <div className="flex justify-around items-center py-1.5 max-w-lg mx-auto">
            {navItems.map(({ path, icon: Icon, label }) => (
              <button
                key={path}
                onClick={() => navigate(path)}
                className={`flex flex-col items-center gap-0.5 px-2 py-1 relative rounded-xl transition-all ${
                  isActive(path) ? "text-primary bg-primary/10" : "text-muted-foreground"
                }`}
              >
                <Icon size={18} strokeWidth={isActive(path) ? 2.5 : 1.5} />
                <span className={`text-[9px] ${isActive(path) ? "font-bold" : ""}`}>{label}</span>
                {label === "Chat" && unreadCount > 0 && (
                  <Badge className="absolute -top-1 -right-0.5 h-4 w-4 p-0 flex items-center justify-center text-[8px] bg-destructive">{unreadCount}</Badge>
                )}
              </button>
            ))}
          </div>
        </div>
      </nav>
    );
  }

  if (theme === "midnight-dark") {
    return (
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card/80 backdrop-blur-xl border-t border-border/50">
        <div className="flex justify-around items-center py-2 max-w-lg mx-auto">
          {navItems.map(({ path, icon: Icon, label }) => (
            <button
              key={path}
              onClick={() => navigate(path)}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 relative transition-all ${
                isActive(path) ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <div className={`p-1 rounded-lg ${isActive(path) ? "bg-primary/10" : ""}`}>
                <Icon size={17} />
              </div>
              <span className="text-[9px]">{label}</span>
              {label === "Chat" && unreadCount > 0 && (
                <Badge className="absolute -top-1 -right-0.5 h-4 w-4 p-0 flex items-center justify-center text-[8px] bg-accent text-accent-foreground">{unreadCount}</Badge>
              )}
            </button>
          ))}
        </div>
      </nav>
    );
  }

  // Lagos Gold default
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50 shadow-[0_-2px_10px_rgba(0,0,0,0.05)]">
      <div className="flex justify-around items-center py-2 max-w-lg mx-auto">
        {navItems.map(({ path, icon: Icon, label }) => (
          <button
            key={path}
            onClick={() => navigate(path)}
            className={`flex flex-col items-center gap-0.5 px-1.5 py-1 relative transition-colors ${
              isActive(path) ? "text-primary" : "text-muted-foreground"
            }`}
          >
            <Icon size={18} />
            <span className="text-[9px]">{label}</span>
            {label === "Chat" && unreadCount > 0 && (
              <Badge className="absolute -top-1 -right-0.5 h-4 w-4 p-0 flex items-center justify-center text-[8px] bg-destructive">{unreadCount}</Badge>
            )}
          </button>
        ))}
      </div>
    </nav>
  );
};

export default ThemedBottomNav;
