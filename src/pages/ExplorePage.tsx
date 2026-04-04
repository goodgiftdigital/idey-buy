import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import ThemedTopBar from "@/components/themed/ThemedTopBar";
import ThemedBottomNav from "@/components/themed/ThemedBottomNav";
import ThemedListingCard from "@/components/themed/ThemedListingCard";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search } from "lucide-react";
import { useNavigate } from "react-router-dom";

const ExplorePage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [listings, setListings] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCat, setSelectedCat] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { navigate("/auth"); return; }
    supabase.from("categories").select("*").order("name").then(({ data }) => setCategories(data || []));
  }, [user]);

  useEffect(() => {
    const search = async () => {
      setLoading(true);
      let q = supabase.from("group_listings").select("*, categories(name, icon)").eq("status", "active");
      if (selectedCat) q = q.eq("category_id", selectedCat);
      if (query.trim()) q = q.ilike("title", `%${query}%`);
      q = q.order("is_featured", { ascending: false }).order("created_at", { ascending: false });
      const { data } = await q;
      setListings(data || []);
      setLoading(false);
    };
    const timer = setTimeout(search, 300);
    return () => clearTimeout(timer);
  }, [query, selectedCat, user]);

  return (
    <div className="min-h-screen bg-background pb-20">
      <ThemedTopBar />
      <div className="p-4 space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
          <Input
            placeholder="Search WhatsApp groups..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          <Badge variant={!selectedCat ? "default" : "outline"} className="cursor-pointer whitespace-nowrap" onClick={() => setSelectedCat(null)}>All</Badge>
          {categories.map((c) => (
            <Badge key={c.id} variant={selectedCat === c.id ? "default" : "outline"} className="cursor-pointer whitespace-nowrap" onClick={() => setSelectedCat(c.id)}>
              {c.icon} {c.name}
            </Badge>
          ))}
        </div>

        {loading ? (
          <p className="text-center text-muted-foreground text-sm py-8">Searching...</p>
        ) : listings.length === 0 ? (
          <p className="text-center text-muted-foreground text-sm py-8">No groups found</p>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {listings.map((l) => <ThemedListingCard key={l.id} listing={l} />)}
          </div>
        )}
      </div>
      <ThemedBottomNav />
    </div>
  );
};

export default ExplorePage;
