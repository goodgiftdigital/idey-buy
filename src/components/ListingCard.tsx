import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Eye, Users, Star } from "lucide-react";

interface ListingCardProps {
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

const ListingCard = ({ listing }: ListingCardProps) => {
  const navigate = useNavigate();

  return (
    <div
      onClick={() => navigate(`/listing/${listing.id}`)}
      className={`bg-card rounded-xl border overflow-hidden cursor-pointer transition-all hover:shadow-md ${
        listing.is_featured ? "ring-2 ring-primary" : ""
      }`}
    >
      <div className="relative h-32">
        {listing.image_url ? (
          <img src={listing.image_url} alt={listing.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-muted flex items-center justify-center text-3xl">📱</div>
        )}
        {listing.is_featured && (
          <Badge className="absolute top-2 left-2 bg-primary text-primary-foreground gap-1">
            <Star size={10} /> Featured
          </Badge>
        )}
        <div className="absolute top-2 right-2 bg-black/60 text-white text-xs px-2 py-0.5 rounded-full">
          ₦{Number(listing.price).toLocaleString()}
        </div>
      </div>

      <div className="p-3">
        <h3 className="font-semibold text-sm line-clamp-1">{listing.title}</h3>
        <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{listing.description}</p>

        <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
          {listing.categories && (
            <span>{listing.categories.icon} {listing.categories.name}</span>
          )}
          <span className="flex items-center gap-0.5"><Users size={10} /> {listing.members_count || 0}</span>
          <span className="flex items-center gap-0.5"><Eye size={10} /> {listing.views_count}</span>
        </div>
      </div>
    </div>
  );
};

export default ListingCard;
