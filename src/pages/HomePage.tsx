import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import ThemedTopBar from "@/components/themed/ThemedTopBar";
import ThemedBottomNav from "@/components/themed/ThemedBottomNav";
import HomeSlider from "@/components/HomeSlider";
import PromoterCard from "@/components/PromoterCard";
import GGDAd from "@/components/GGDAd";
import OnboardingGuide from "@/components/OnboardingGuide";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, ArrowRight, Megaphone, Users, TrendingUp } from "lucide-react";
import SEO from "@/components/SEO";

const HomePage = () => {
  const { user, loading: authLoading, isPromoter, promoterProfile } = useAuth();
  const navigate = useNavigate();
  const [tags, setTags] = useState<any[]>([]);
  const [featuredPromoters, setFeaturedPromoters] = useState<any[]>([]);
  const [topPromoters, setTopPromoters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) { navigate("/auth"); return; }
    if (user) fetchData();
  }, [user, authLoading]);

  const fetchData = async () => {
    setLoading(true);
    const [{ data: t }, { data: featured }, { data: top }] = await Promise.all([
      supabase.from("niche_tags").select("*").order("name"),
      supabase.from("promoter_profiles").select("*, promoter_groups(*)").eq("verification_status", "approved").eq("is_featured", true).limit(4),
      supabase.from("promoter_profiles").select("*, promoter_groups(*)").eq("verification_status", "approved").order("avg_rating", { ascending: false }).limit(6),
    ]);
    setTags(t || []);
    setFeaturedPromoters(featured || []);
    setTopPromoters(top || []);
    setLoading(false);
  };

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center"><Skeleton className="h-8 w-32" /></div>;
  }

  return (
    <>
      <SEO title={`Home – I Dey Buy WhatsApp`} description={`Discover trending WhatsApp groups, promoters and ad opportunities in Nigeria.`} />
      <div className="min-h-screen bg-background pb-20 animate-fade-in">
      <ThemedTopBar />
      <HomeSlider />

      {!isPromoter && !promoterProfile && (
        <OnboardingGuide
          storageKey="onboard_business_v1"
          title="🚀 How to Book a Promotion"
          steps={[
            { emoji: "🔍", title: "Browse promoters", desc: "Filter by niche, price & rating" },
            { emoji: "✅", title: "Select groups", desc: "Pick one or many groups in a single order" },
            { emoji: "📤", title: "Upload your ad", desc: "Add a flyer, link & write-up" },
            { emoji: "🛡️", title: "Track in escrow", desc: "Pay safely, confirm delivery, leave a review" },
          ]}
        />
      )}

      {/* Quick actions */}
      <div className="px-4 mt-4">
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            className="h-auto py-3 flex flex-col items-center gap-1 border-primary/30"
            onClick={() => navigate("/promoters")}
          >
            <Search size={18} className="text-primary" />
            <span className="text-xs font-bold">Find Promoters</span>
          </Button>
          {isPromoter || promoterProfile ? (
            <Button
              variant="outline"
              className="h-auto py-3 flex flex-col items-center gap-1 border-accent/30"
              onClick={() => navigate("/promoter/dashboard")}
            >
              <TrendingUp size={18} className="text-accent" />
              <span className="text-xs font-bold">Promoter Dashboard</span>
            </Button>
          ) : (
            <Button
              variant="outline"
              className="h-auto py-3 flex flex-col items-center gap-1 border-accent/30"
              onClick={() => navigate("/promoter/apply")}
            >
              <Megaphone size={18} className="text-accent" />
              <span className="text-xs font-bold">Become a Promoter</span>
            </Button>
          )}
        </div>
      </div>

      {/* Browse by niche */}
      <div className="px-4 mt-4">
        <h2 className="font-bold text-sm mb-2">Browse by Niche</h2>
        <div className="flex gap-1.5 overflow-x-auto pb-2 scrollbar-hide">
          {tags.map(t => (
            <Badge
              key={t.id}
              variant="outline"
              className="cursor-pointer whitespace-nowrap text-[10px] hover:bg-primary/10"
              onClick={() => navigate("/promoters")}
            >
              {t.name}
            </Badge>
          ))}
        </div>
      </div>

      {/* GGD Ad */}
      <GGDAd />

      {/* Featured promoters */}
      {featuredPromoters.length > 0 && (
        <div className="px-4 mt-2">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-bold text-sm">⭐ Featured Promoters</h2>
            <button onClick={() => navigate("/promoters")} className="text-xs text-primary font-medium flex items-center gap-0.5">
              See All <ArrowRight size={12} />
            </button>
          </div>
          <div className="space-y-3">
            {featuredPromoters.map(p => <PromoterCard key={p.id} promoter={p} />)}
          </div>
        </div>
      )}

      {/* Top rated */}
      <div className="px-4 mt-4">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-bold text-sm">🔥 Top Rated Promoters</h2>
          <button onClick={() => navigate("/promoters")} className="text-xs text-primary font-medium flex items-center gap-0.5">
            See All <ArrowRight size={12} />
          </button>
        </div>
        {loading ? (
          [1, 2, 3].map(i => <Skeleton key={i} className="h-32 rounded-2xl mb-3" />)
        ) : topPromoters.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Users size={40} className="mx-auto mb-2" />
            <p className="text-sm">No promoters yet. Be the first!</p>
            <Button size="sm" className="mt-3" onClick={() => navigate("/promoter/apply")}>
              Apply as Promoter
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {topPromoters.map(p => <PromoterCard key={p.id} promoter={p} />)}
          </div>
        )}
      </div>

      {/* Templates CTA */}
      <div className="px-4 mt-4">
        <Button variant="outline" className="w-full text-xs border-accent text-accent gap-1.5" onClick={() => navigate("/templates")}>
          📝 Browse Promotion Templates
        </Button>
      </div>

      <ThemedBottomNav />
    </div>
    </>
  );
};

export default HomePage;
