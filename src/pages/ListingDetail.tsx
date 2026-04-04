import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import ThemedTopBar from "@/components/themed/ThemedTopBar";
import ThemedBottomNav from "@/components/themed/ThemedBottomNav";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/use-toast";
import { ArrowLeft, Eye, Users, Star, MessageCircle, Share2, ExternalLink } from "lucide-react";

const ListingDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [listing, setListing] = useState<any>(null);
  const [owner, setOwner] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    const fetch = async () => {
      const { data } = await supabase
        .from("group_listings")
        .select("*, categories(name, icon)")
        .eq("id", id)
        .single();
      if (data) {
        setListing(data);
        // Increment views
        await supabase.from("group_listings").update({ views_count: (data.views_count || 0) + 1 }).eq("id", id);
        // Fetch owner
        const { data: ownerData } = await supabase.from("profiles").select("*").eq("id", data.owner_id).single();
        setOwner(ownerData);
      }
      setLoading(false);
    };
    fetch();
  }, [id]);

  const handleContact = async () => {
    if (!user || !listing) return;
    // Check for existing conversation
    const { data: existing } = await supabase
      .from("conversations")
      .select("id")
      .eq("listing_id", listing.id)
      .eq("buyer_id", user.id)
      .eq("seller_id", listing.owner_id)
      .maybeSingle();

    if (existing) {
      navigate(`/chat/${existing.id}`);
    } else {
      const { data: conv, error } = await supabase
        .from("conversations")
        .insert({ listing_id: listing.id, buyer_id: user.id, seller_id: listing.owner_id })
        .select()
        .single();
      if (conv) navigate(`/chat/${conv.id}`);
      if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleWhatsApp = () => {
    if (owner?.phone) {
      window.open(`https://wa.me/${owner.phone.replace(/\D/g, "")}?text=Hi! I'm interested in your WhatsApp group "${listing.title}" listed on I Dey Buy WhatsApp.`, "_blank");
    } else {
      toast({ title: "No WhatsApp number", description: "Seller hasn't added a phone number.", variant: "destructive" });
    }
  };

  const handleShare = async () => {
    if (!user || !listing) return;
    const url = `${window.location.origin}/listing/${listing.id}`;
    try {
      await navigator.share({ title: listing.title, text: listing.description, url });
      // Record share earning
      const { data: settings } = await supabase.from("admin_settings").select("value").eq("key", "share_earn_credits").single();
      const credits = parseInt(settings?.value || "1");
      
      await supabase.from("share_earnings").insert({
        user_id: user.id, listing_id: listing.id, platform: "native", credits_earned: credits,
      });
      await supabase.from("credit_transactions").insert({
        user_id: user.id, amount: credits, type: "share", description: `Shared listing: ${listing.title}`,
      });
      await supabase.from("profiles").update({
        credit_balance: (await supabase.from("profiles").select("credit_balance").eq("id", user.id).single()).data!.credit_balance + credits,
      }).eq("id", user.id);

      toast({ title: `+${credits} credits earned! 🎉`, description: "Thanks for sharing!" });
    } catch {
      navigator.clipboard.writeText(url);
      toast({ title: "Link copied!" });
    }
  };

  if (loading) return <div className="min-h-screen bg-background"><ThemedTopBar /><div className="p-4 text-center">Loading...</div><ThemedBottomNav /></div>;
  if (!listing) return <div className="min-h-screen bg-background"><ThemedTopBar /><div className="p-4 text-center">Listing not found</div><ThemedBottomNav /></div>;

  return (
    <div className="min-h-screen bg-background pb-20">
      <ThemedTopBar />
      
      <div className="relative">
        {listing.image_url ? (
          <img src={listing.image_url} alt={listing.title} className="w-full h-56 object-cover" />
        ) : (
          <div className="w-full h-56 bg-muted flex items-center justify-center text-6xl">📱</div>
        )}
        <button onClick={() => navigate(-1)} className="absolute top-4 left-4 bg-black/40 text-white rounded-full p-2">
          <ArrowLeft size={18} />
        </button>
        {listing.is_featured && (
          <Badge className="absolute top-4 right-4 gap-1"><Star size={10} /> Featured</Badge>
        )}
      </div>

      <div className="p-4 space-y-4">
        <div>
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold">{listing.title}</h1>
            <span className="text-xl font-bold text-primary">₦{Number(listing.price).toLocaleString()}</span>
          </div>
          {listing.categories && (
            <Badge variant="outline" className="mt-1">{listing.categories.icon} {listing.categories.name}</Badge>
          )}
        </div>

        <div className="flex gap-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1"><Users size={14} /> {listing.members_count || 0} members</span>
          <span className="flex items-center gap-1"><Eye size={14} /> {listing.views_count} views</span>
        </div>

        <div>
          <h3 className="font-semibold text-sm mb-1">Description</h3>
          <p className="text-sm text-muted-foreground">{listing.description}</p>
        </div>

        {owner && (
          <div className="flex items-center gap-3 bg-muted rounded-lg p-3">
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
              {(owner.username || "U")[0].toUpperCase()}
            </div>
            <div>
              <p className="font-semibold text-sm">{owner.username || owner.full_name || "User"}</p>
              <p className="text-xs text-muted-foreground">Seller</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2">
          <Button onClick={handleContact} className="col-span-1">
            <MessageCircle size={16} className="mr-1" /> Chat
          </Button>
          <Button onClick={handleWhatsApp} variant="outline" className="col-span-1">
            <ExternalLink size={16} className="mr-1" /> WhatsApp
          </Button>
          <Button onClick={handleShare} variant="secondary" className="col-span-1">
            <Share2 size={16} className="mr-1" /> Share
          </Button>
        </div>
      </div>

      <ThemedBottomNav />
    </div>
  );
};

export default ListingDetail;
