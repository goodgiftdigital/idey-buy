import { useNavigate } from "react-router-dom";
import { useTheme } from "@/contexts/ThemeContext";
import { Badge } from "@/components/ui/badge";
import { Eye, Users, Star, Flame } from "lucide-react";

interface ThemedListingCardProps {
  listing: {
    id: string;
    title: string;
    description: string;
    image_url: string | null;
    price: number;
    members_count: number | null;
    views_count: number;
    is_featured: boolean;
    categories?: { name: string; icon: string | null } | null;
  };
}

const ThemedListingCard = ({ listing }: ThemedListingCardProps) => {
  const navigate = useNavigate();
  const { theme } = useTheme();

  if (theme === "naija-pride") {
    return (
      <div
        onClick={() => navigate(`/listing/${listing.id}`)}
        className={`bg-card rounded-2xl border-2 overflow-hidden cursor-pointer transition-all hover:shadow-xl hover:-translate-y-1 ${
          listing.is_featured ? "border-primary shadow-lg" : "border-border"
        }`}
      >
        <div className="relative h-28">
          {listing.image_url ? (
            <img src={listing.image_url} alt={listing.title} className="w-full h-full object-cover" loading="lazy" />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-primary/30 to-primary/10 flex items-center justify-center text-4xl">🇳🇬</div>
          )}
          {listing.is_featured && (
            <div className="absolute top-0 left-0 right-0 bg-primary/90 text-primary-foreground text-[9px] font-bold text-center py-0.5 tracking-wider uppercase flex items-center justify-center gap-1">
              <Flame size={9} /> Hot Deal
            </div>
          )}
        </div>
        <div className="p-3">
          <div className="flex items-start justify-between gap-1">
            <h3 className="font-bold text-xs line-clamp-1 flex-1">{listing.title}</h3>
            <span className="text-xs font-extrabold text-primary whitespace-nowrap">₦{Number(listing.price).toLocaleString()}</span>
          </div>
          <p className="text-[10px] text-muted-foreground line-clamp-1 mt-0.5">{listing.description}</p>
          <div className="flex items-center gap-2 mt-2">
            {listing.categories && <span className="text-[9px] bg-primary/10 text-primary font-bold rounded px-1.5 py-0.5">{listing.categories.icon} {listing.categories.name}</span>}
            <span className="text-[9px] text-muted-foreground flex items-center gap-0.5"><Users size={9} />{listing.members_count || 0}</span>
          </div>
        </div>
      </div>
    );
  }

  if (theme === "midnight-dark") {
    return (
      <div
        onClick={() => navigate(`/listing/${listing.id}`)}
        className={`bg-card rounded-2xl overflow-hidden cursor-pointer transition-all hover:shadow-2xl hover:-translate-y-1 border border-border/50 ${
          listing.is_featured ? "ring-1 ring-accent/50 shadow-[0_0_30px_hsl(var(--accent)/0.15)]" : ""
        }`}
      >
        <div className="relative h-32">
          {listing.image_url ? (
            <img src={listing.image_url} alt={listing.title} className="w-full h-full object-cover" loading="lazy" />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-primary/20 via-accent/10 to-primary/5 flex items-center justify-center text-3xl">✨</div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-card/80 to-transparent" />
          <div className="absolute bottom-2 left-3 right-3">
            <h3 className="font-bold text-sm text-foreground line-clamp-1 drop-shadow">{listing.title}</h3>
          </div>
          {listing.is_featured && (
            <Badge className="absolute top-2 right-2 bg-accent/90 text-accent-foreground gap-0.5 text-[9px] backdrop-blur-sm">
              <Star size={8} /> Featured
            </Badge>
          )}
        </div>
        <div className="p-3 pt-1">
          <p className="text-[10px] text-muted-foreground line-clamp-1">{listing.description}</p>
          <div className="flex items-center justify-between mt-2">
            <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
              {listing.categories && <span className="text-accent">{listing.categories.icon} {listing.categories.name}</span>}
              <span className="flex items-center gap-0.5"><Users size={9} />{listing.members_count || 0}</span>
            </div>
            <span className="text-xs font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">₦{Number(listing.price).toLocaleString()}</span>
          </div>
        </div>
      </div>
    );
  }

  // Lagos Gold default
  return (
    <div
      onClick={() => navigate(`/listing/${listing.id}`)}
      className={`bg-card rounded-xl border overflow-hidden cursor-pointer transition-all hover:shadow-lg hover:-translate-y-0.5 ${
        listing.is_featured ? "ring-2 ring-accent shadow-[var(--shadow-gold)]" : ""
      }`}
    >
      <div className="relative h-32">
        {listing.image_url ? (
          <img src={listing.image_url} alt={listing.title} className="w-full h-full object-cover" loading="lazy" />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center text-3xl">📱</div>
        )}
        {listing.is_featured && (
          <Badge className="absolute top-2 left-2 bg-accent text-accent-foreground gap-1 text-[10px]">
            <Star size={8} /> Featured
          </Badge>
        )}
        <div className="absolute top-2 right-2 bg-foreground/70 text-background text-xs px-2 py-0.5 rounded-full font-bold">
          ₦{Number(listing.price).toLocaleString()}
        </div>
      </div>
      <div className="p-3">
        <h3 className="font-semibold text-sm line-clamp-1">{listing.title}</h3>
        <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{listing.description}</p>
        <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
          {listing.categories && <span className="text-accent font-medium">{listing.categories.icon} {listing.categories.name}</span>}
          <span className="flex items-center gap-0.5"><Users size={10} /> {listing.members_count || 0}</span>
          <span className="flex items-center gap-0.5"><Eye size={10} /> {listing.views_count}</span>
        </div>
      </div>
    </div>
  );
};

export default ThemedListingCard;
