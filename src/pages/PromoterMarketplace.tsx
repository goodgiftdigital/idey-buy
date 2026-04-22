import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import ThemedTopBar from "@/components/themed/ThemedTopBar";
import ThemedBottomNav from "@/components/themed/ThemedBottomNav";
import PromoterCard from "@/components/PromoterCard";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, SlidersHorizontal } from "lucide-react";
import SEO from "@/components/SEO";

const PromoterMarketplace = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [promoters, setPromoters] = useState<any[]>([]);
  const [tags, setTags] = useState<any[]>([]);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"rating" | "price" | "members">("rating");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) { navigate("/auth"); return; }
    if (user) fetchData();
  }, [user, authLoading]);

  const fetchData = async () => {
    setLoading(true);
    const [{ data: p }, { data: t }] = await Promise.all([
      supabase
        .from("promoter_profiles")
        .select("*, promoter_groups(*)")
        .eq("verification_status", "approved")
        .then(async (res) => {
          const data = res.data || [];
          const userIds = data.map((p: any) => p.user_id);
          if (userIds.length === 0) return { data };
          const { data: profs } = await supabase.from("profiles").select("id, username, avatar_url").in("id", userIds);
          const map = new Map((profs || []).map((p: any) => [p.id, p]));
          return { data: data.map((p: any) => ({ ...p, profiles: map.get(p.user_id) || null })) };
        }),
      supabase.from("niche_tags").select("*").order("name"),
    ]);
    setPromoters(p || []);
    setTags(t || []);
    setLoading(false);
  };

  const filtered = promoters
    .filter(p => {
      if (search) {
        const q = search.toLowerCase();
        if (!p.brand_name.toLowerCase().includes(q) && !(p.bio || "").toLowerCase().includes(q)) return false;
      }
      if (selectedTag) {
        const groups = p.promoter_groups || [];
        if (!groups.some((g: any) => (g.tags || []).includes(selectedTag) || g.niche?.toLowerCase() === selectedTag.toLowerCase())) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "rating") return Number(b.avg_rating) - Number(a.avg_rating);
      if (sortBy === "members") {
        const aM = (a.promoter_groups || []).reduce((s: number, g: any) => s + (g.members_count || 0), 0);
        const bM = (b.promoter_groups || []).reduce((s: number, g: any) => s + (g.members_count || 0), 0);
        return bM - aM;
      }
      const aP = Math.min(...(a.promoter_groups || []).map((g: any) => Number(g.price_per_post) || Infinity));
      const bP = Math.min(...(b.promoter_groups || []).map((g: any) => Number(g.price_per_post) || Infinity));
      return aP - bP;
    });

  // Featured first
  const featured = filtered.filter(p => p.is_featured);
  const rest = filtered.filter(p => !p.is_featured);
  const sorted = [...featured, ...rest];

  return (
    <>
      <SEO title={`Promoter Marketplace – Find WhatsApp Promoters`} description={`Browse verified WhatsApp group promoters in Lagos and Nigeria. Filter by niche, price and rating.`} />
      <div className="min-h-screen bg-background pb-20">
      <ThemedTopBar />
      
      <div className="px-4 pt-4">
        <h1 className="font-bold text-lg">Find Promoters</h1>
        <p className="text-xs text-muted-foreground mb-3">Discover verified WhatsApp promoters for your business</p>

        {/* Search */}
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
          <Input
            placeholder="Search promoters..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Sort */}
        <div className="flex gap-2 mb-3">
          {(["rating", "price", "members"] as const).map(s => (
            <Badge
              key={s}
              variant={sortBy === s ? "default" : "outline"}
              className="cursor-pointer text-[10px]"
              onClick={() => setSortBy(s)}
            >
              {s === "rating" ? "⭐ Top Rated" : s === "price" ? "💰 Price" : "👥 Audience"}
            </Badge>
          ))}
        </div>

        {/* Tags */}
        <div className="flex gap-1.5 overflow-x-auto pb-2 scrollbar-hide mb-3">
          <Badge
            variant={selectedTag === null ? "default" : "outline"}
            className="cursor-pointer whitespace-nowrap text-[10px]"
            onClick={() => setSelectedTag(null)}
          >
            All Niches
          </Badge>
          {tags.map((t) => (
            <Badge
              key={t.id}
              variant={selectedTag === t.name ? "default" : "outline"}
              className="cursor-pointer whitespace-nowrap text-[10px]"
              onClick={() => setSelectedTag(selectedTag === t.name ? null : t.name)}
            >
              {t.name}
            </Badge>
          ))}
        </div>
      </div>

      {/* Results */}
      <div className="px-4 space-y-3">
        {loading ? (
          [1, 2, 3].map(i => <Skeleton key={i} className="h-40 rounded-2xl" />)
        ) : sorted.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <p className="text-3xl mb-2">🔍</p>
            <p className="text-sm">No promoters found</p>
          </div>
        ) : (
          sorted.map(p => <PromoterCard key={p.id} promoter={p} />)
        )}
      </div>

      <ThemedBottomNav />
    </div>
    </>
  );
};

export default PromoterMarketplace;
