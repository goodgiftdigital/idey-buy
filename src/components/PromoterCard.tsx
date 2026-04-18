import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Star, Users, ShieldCheck, Zap, TrendingUp } from "lucide-react";

interface PromoterCardProps {
  promoter: {
    id: string;
    user_id: string;
    brand_name: string;
    bio: string | null;
    is_verified: boolean;
    engagement_score: string;
    avg_rating: number;
    total_orders: number;
    is_featured: boolean;
    profiles?: { username: string | null; avatar_url: string | null } | null;
    promoter_groups?: { id: string; group_name: string; niche: string; members_count: number; price_per_post: number; tags: string[] }[];
  };
}

const getEngagementColor = (score: string) => {
  if (score === "high") return "bg-primary/10 text-primary border-primary/30";
  if (score === "medium") return "bg-accent/10 text-accent border-accent/30";
  return "bg-muted text-muted-foreground border-border";
};

const PromoterCard = ({ promoter }: PromoterCardProps) => {
  const navigate = useNavigate();
  const groups = promoter.promoter_groups || [];
  const minPrice = groups.length > 0 ? Math.min(...groups.map(g => Number(g.price_per_post))) : 0;
  const totalMembers = groups.reduce((sum, g) => sum + (g.members_count || 0), 0);
  const allTags = [...new Set(groups.flatMap(g => g.tags || []))].slice(0, 3);

  return (
    <div
      onClick={() => navigate(`/promoter/${promoter.id}`)}
      className={`bg-card rounded-2xl border overflow-hidden cursor-pointer transition-all hover:shadow-lg hover:-translate-y-0.5 ${
        promoter.is_featured ? "ring-2 ring-accent shadow-[0_0_20px_hsl(var(--accent)/0.15)]" : ""
      }`}
    >
      <div className="p-4">
        {/* Header */}
        <div className="flex items-start gap-3">
          {promoter.profiles?.avatar_url ? (
            <img src={promoter.profiles.avatar_url} alt={promoter.brand_name} className="w-12 h-12 rounded-xl object-cover shrink-0" />
          ) : (
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-bold text-lg shrink-0">
              {promoter.brand_name[0].toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="font-bold text-sm truncate">{promoter.brand_name}</h3>
              {promoter.is_verified && <ShieldCheck size={14} className="text-primary shrink-0" />}
            </div>
            {promoter.bio && (
              <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">{promoter.bio}</p>
            )}
          </div>
        </div>

        {/* Stats row */}
        <div className="flex items-center gap-3 mt-3">
          <div className="flex items-center gap-1 text-xs">
            <Star size={12} className="text-accent fill-accent" />
            <span className="font-bold">{Number(promoter.avg_rating).toFixed(1)}</span>
          </div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Users size={12} />
            <span>{totalMembers.toLocaleString()}</span>
          </div>
          <Badge variant="outline" className={`text-[9px] ${getEngagementColor(promoter.engagement_score)}`}>
            <Zap size={8} className="mr-0.5" />
            {promoter.engagement_score === "high" ? "High" : promoter.engagement_score === "medium" ? "Medium" : "Low"} Engagement
          </Badge>
        </div>

        {/* Tags */}
        {allTags.length > 0 && (
          <div className="flex gap-1 mt-2 flex-wrap">
            {allTags.map(tag => (
              <Badge key={tag} variant="secondary" className="text-[9px] px-1.5 py-0">{tag}</Badge>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between mt-3 pt-2 border-t border-border/50">
          <span className="text-[10px] text-muted-foreground">{groups.length} group{groups.length !== 1 ? "s" : ""} • {promoter.total_orders} orders</span>
          {minPrice > 0 && (
            <span className="text-sm font-bold text-primary">From ₦{minPrice.toLocaleString()}</span>
          )}
        </div>
      </div>
    </div>
  );
};

export default PromoterCard;
