import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import ThemedTopBar from "@/components/themed/ThemedTopBar";
import ThemedBottomNav from "@/components/themed/ThemedBottomNav";
import HomeSlider from "@/components/HomeSlider";
import ThemedListingCard from "@/components/themed/ThemedListingCard";
import GGDAd from "@/components/GGDAd";
import GGDAdCreator from "@/components/GGDAdCreator";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

const HomePage = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [categories, setCategories] = useState<any[]>([]);
  const [featuredListings, setFeaturedListings] = useState<any[]>([]);
  const [allListings, setAllListings] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAdCreator, setShowAdCreator] = useState(false);
  const [adCreatorEnabled, setAdCreatorEnabled] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/auth");
      return;
    }
    if (user) fetchData();
  }, [user, authLoading, selectedCategory]);

  const fetchData = async () => {
    setLoading(true);
    const [{ data: cats }, { data: featured }, listings, { data: adSetting }] = await Promise.all([
      supabase.from("categories").select("*").order("name"),
      supabase.from("group_listings").select("*, categories(name, icon)").eq("is_featured", true).eq("status", "active").order("created_at", { ascending: false }).limit(6),
      selectedCategory
        ? supabase.from("group_listings").select("*, categories(name, icon)").eq("status", "active").eq("category_id", selectedCategory).order("created_at", { ascending: false })
        : supabase.from("group_listings").select("*, categories(name, icon)").eq("status", "active").order("created_at", { ascending: false }),
      supabase.from("admin_settings").select("value").eq("key", "ad_creator_enabled").maybeSingle(),
    ]);

    setCategories(cats || []);
    setFeaturedListings(featured || []);
    setAllListings(listings.data || []);
    setAdCreatorEnabled(adSetting?.value === "true");
    setLoading(false);
  };

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center"><Skeleton className="h-8 w-32" /></div>;
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <ThemedTopBar />
      <HomeSlider />

      {/* Categories */}
      <div className="px-4 mt-4">
        <h2 className="font-bold text-sm mb-2">Categories</h2>
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          <Badge
            variant={selectedCategory === null ? "default" : "outline"}
            className="cursor-pointer whitespace-nowrap"
            onClick={() => setSelectedCategory(null)}
          >
            All
          </Badge>
          {categories.map((cat) => (
            <Badge
              key={cat.id}
              variant={selectedCategory === cat.id ? "default" : "outline"}
              className="cursor-pointer whitespace-nowrap"
              onClick={() => setSelectedCategory(cat.id)}
            >
              {cat.icon} {cat.name}
            </Badge>
          ))}
        </div>
      </div>

      {/* GGD Ad */}
      <GGDAd />

      {/* Featured Listings */}
      {featuredListings.length > 0 && !selectedCategory && (
        <div className="px-4 mt-2">
          <h2 className="font-bold text-sm mb-2">🔥 Featured Groups</h2>
          <div className="grid grid-cols-2 gap-3">
             {featuredListings.map((l) => (
              <ThemedListingCard key={l.id} listing={l} />
            ))}
          </div>
        </div>
      )}

      {/* All Listings */}
      <div className="px-4 mt-4">
        <h2 className="font-bold text-sm mb-2">
          {selectedCategory ? "Filtered Groups" : "All Groups"}
        </h2>
        {loading ? (
          <div className="grid grid-cols-2 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-48 rounded-xl" />
            ))}
          </div>
        ) : allListings.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <p className="text-3xl mb-2">📱</p>
            <p className="text-sm">No groups listed yet. Be the first!</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {allListings.map((l) => (
              <ThemedListingCard key={l.id} listing={l} />
            ))}
          </div>
        )}
      </div>

      {/* Ad Creator */}
      {adCreatorEnabled && (
        <div className="px-4 mt-6">
          <Button variant="outline" className="w-full text-xs border-accent text-accent mb-2" onClick={() => setShowAdCreator(!showAdCreator)}>
            📢 {showAdCreator ? "Hide" : "Create Free Ad"}
          </Button>
          {showAdCreator && <GGDAdCreator />}
        </div>
      )}

      <ThemedBottomNav />
    </div>
  );
};

export default HomePage;
