import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import ThemedTopBar from "@/components/themed/ThemedTopBar";
import ThemedBottomNav from "@/components/themed/ThemedBottomNav";
import { formatDistanceToNow } from "date-fns";
import SEO from "@/components/SEO";

const ChatList = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [conversations, setConversations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { navigate("/auth"); return; }
    const fetch = async () => {
      const { data } = await supabase
        .from("conversations")
        .select("*")
        .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
        .order("updated_at", { ascending: false });

      if (data) {
        const enriched = await Promise.all(data.map(async (conv) => {
          const otherId = conv.buyer_id === user.id ? conv.seller_id : conv.buyer_id;
          const { data: profile } = await supabase.from("profiles").select("username, avatar_url").eq("id", otherId).single();
          const { data: lastMsg } = await supabase.from("messages").select("content, created_at, sender_id, is_read")
            .eq("conversation_id", conv.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
          const { count } = await supabase.from("messages").select("*", { count: "exact", head: true })
            .eq("conversation_id", conv.id).eq("is_read", false).neq("sender_id", user.id);
          return { ...conv, otherUser: profile, lastMessage: lastMsg, unread: count || 0 };
        }));
        setConversations(enriched);
      }
      setLoading(false);
    };
    fetch();
  }, [user]);

  return (
    <>
      <SEO title={`Chats – I Dey Buy WhatsApp`} description={`View your conversations with promoters and businesses on I Dey Buy WhatsApp.`} />
      <div className="min-h-screen bg-background pb-20">
      <ThemedTopBar />
      <div className="p-4">
        <h1 className="text-xl font-bold mb-4">Messages</h1>
        {loading ? (
          <p className="text-center text-muted-foreground">Loading...</p>
        ) : conversations.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <p className="text-3xl mb-2">💬</p>
            <p className="text-sm">No conversations yet</p>
          </div>
        ) : (
          <div className="space-y-2">
            {conversations.map((conv) => (
              <div
                key={conv.id}
                onClick={() => navigate(`/chat/${conv.id}`)}
                className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                  conv.unread > 0 ? "bg-primary/5 border border-primary/20" : "bg-card border"
                }`}
              >
                <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold shrink-0">
                  {(conv.otherUser?.username || "U")[0].toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-sm">{conv.otherUser?.username || "User"}</span>
                    {conv.lastMessage && (
                      <span className="text-[10px] text-muted-foreground">
                        {formatDistanceToNow(new Date(conv.lastMessage.created_at), { addSuffix: true })}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {conv.lastMessage?.content || "Start a conversation"}
                  </p>
                </div>
                {conv.unread > 0 && (
                  <span className="bg-primary text-primary-foreground text-[10px] rounded-full h-5 w-5 flex items-center justify-center">
                    {conv.unread}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      <ThemedBottomNav />
    </div>
    </>
  );
};

export default ChatList;
