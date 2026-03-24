import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Send, ExternalLink } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

const ChatRoom = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [conversation, setConversation] = useState<any>(null);
  const [otherUser, setOtherUser] = useState<any>(null);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!id || !user) return;

    const fetchConv = async () => {
      const { data: conv } = await supabase.from("conversations")
        .select("*, group_listings(title, image_url, price)")
        .eq("id", id).single();
      if (conv) {
        setConversation(conv);
        const otherId = conv.buyer_id === user.id ? conv.seller_id : conv.buyer_id;
        const { data: profile } = await supabase.from("profiles").select("*").eq("id", otherId).single();
        setOtherUser(profile);
      }
    };

    const fetchMessages = async () => {
      const { data } = await supabase.from("messages")
        .select("*").eq("conversation_id", id).order("created_at", { ascending: true });
      if (data) setMessages(data);
      // Mark as read
      await supabase.from("messages").update({ is_read: true })
        .eq("conversation_id", id).neq("sender_id", user.id).eq("is_read", false);
    };

    fetchConv();
    fetchMessages();

    const channel = supabase
      .channel(`chat-${id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${id}` },
        (payload) => {
          setMessages((prev) => [...prev, payload.new]);
          if (payload.new.sender_id !== user.id) {
            supabase.from("messages").update({ is_read: true }).eq("id", payload.new.id);
          }
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [id, user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!newMessage.trim() || !user || !id || sending) return;
    setSending(true);
    const { error } = await supabase.from("messages").insert({
      conversation_id: id, sender_id: user.id, content: newMessage.trim(),
    });
    if (!error) {
      setNewMessage("");
      await supabase.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", id);
    }
    setSending(false);
  };

  const handleWhatsApp = () => {
    if (otherUser?.phone) {
      const listing = conversation?.group_listings;
      const text = listing
        ? `Hi! Regarding "${listing.title}" on I Dey Buy WhatsApp.`
        : "Hi from I Dey Buy WhatsApp!";
      window.open(`https://wa.me/${otherUser.phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`, "_blank");
    }
  };

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <div className="bg-primary text-primary-foreground px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate("/chat")}><ArrowLeft size={20} /></button>
        <div className="w-8 h-8 rounded-full bg-primary-foreground/20 flex items-center justify-center text-xs font-bold">
          {(otherUser?.username || "U")[0].toUpperCase()}
        </div>
        <div className="flex-1">
          <p className="font-semibold text-sm">{otherUser?.username || "User"}</p>
          {conversation?.group_listings && (
            <p className="text-[10px] opacity-80">{conversation.group_listings.title}</p>
          )}
        </div>
        {otherUser?.phone && (
          <button onClick={handleWhatsApp} className="bg-primary-foreground/20 rounded-full p-2">
            <ExternalLink size={14} />
          </button>
        )}
      </div>

      {/* Listing card */}
      {conversation?.group_listings && (
        <div className="px-4 py-2 bg-muted border-b">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold">{conversation.group_listings.title}</span>
            <span className="text-primary font-bold">₦{Number(conversation.group_listings.price).toLocaleString()}</span>
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {messages.map((msg) => {
          const isMine = msg.sender_id === user?.id;
          return (
            <div key={msg.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[75%] rounded-2xl px-3 py-2 ${
                isMine ? "bg-primary text-primary-foreground rounded-br-md" : "bg-muted rounded-bl-md"
              }`}>
                <p className="text-sm">{msg.content}</p>
                <p className={`text-[10px] mt-1 ${isMine ? "text-primary-foreground/60" : "text-muted-foreground"}`}>
                  {formatDistanceToNow(new Date(msg.created_at), { addSuffix: true })}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t bg-card flex gap-2">
        <Input
          placeholder="Type a message..."
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          className="flex-1"
        />
        <Button size="icon" onClick={sendMessage} disabled={sending || !newMessage.trim()}>
          <Send size={18} />
        </Button>
      </div>
    </div>
  );
};

export default ChatRoom;
