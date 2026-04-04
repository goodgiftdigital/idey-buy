import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import ThemedTopBar from "@/components/themed/ThemedTopBar";
import ThemedBottomNav from "@/components/themed/ThemedBottomNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/use-toast";
import { Upload, Link } from "lucide-react";

const CreateListing = () => {
  const { user, creditBalance, refreshCredits } = useAuth();
  const navigate = useNavigate();
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [imageMode, setImageMode] = useState<"upload" | "url">("upload");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [listingCost, setListingCost] = useState(2);
  const [form, setForm] = useState({
    title: "", description: "", category_id: "", whatsapp_link: "",
    price: "", members_count: "", image_url: "",
  });

  useEffect(() => {
    if (!user) { navigate("/auth"); return; }
    supabase.from("categories").select("*").order("name").then(({ data }) => setCategories(data || []));
    supabase.from("admin_settings").select("value").eq("key", "listing_credit_cost").single().then(({ data }) => {
      if (data) setListingCost(parseInt(data.value));
    });
  }, [user]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (creditBalance < listingCost) {
      toast({ title: "Insufficient credits", description: `You need ${listingCost} credits to list. Current: ${creditBalance}`, variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      let imageUrl = form.image_url;

      if (imageMode === "upload" && imageFile) {
        const ext = imageFile.name.split(".").pop();
        const path = `${user.id}/${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage.from("group-images").upload(path, imageFile);
        if (uploadError) throw uploadError;
        const { data: urlData } = supabase.storage.from("group-images").getPublicUrl(path);
        imageUrl = urlData.publicUrl;
      }

      const { error } = await supabase.from("group_listings").insert({
        owner_id: user.id,
        title: form.title,
        description: form.description,
        category_id: form.category_id,
        whatsapp_link: form.whatsapp_link,
        price: parseFloat(form.price) || 0,
        members_count: parseInt(form.members_count) || 0,
        image_url: imageUrl || null,
      });

      if (error) throw error;

      // Deduct credits
      await supabase.from("profiles").update({ credit_balance: creditBalance - listingCost }).eq("id", user.id);
      await supabase.from("credit_transactions").insert({
        user_id: user.id, amount: -listingCost, type: "spend", description: "Listed a WhatsApp group",
      });

      await refreshCredits();
      toast({ title: "Group listed! 🎉", description: `${listingCost} credits spent.` });
      navigate("/");
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <ThemedTopBar />
      <div className="p-4">
        <h1 className="text-xl font-bold mb-1">Sell Your WhatsApp Group</h1>
        <p className="text-xs text-muted-foreground mb-4">Cost: {listingCost} credits • Your balance: {creditBalance}</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Group Name *</Label>
            <Input placeholder="e.g. Premium Forex Signals" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>

          <div className="space-y-2">
            <Label>Category *</Label>
            <Select value={form.category_id} onValueChange={(v) => setForm({ ...form, category_id: v })}>
              <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
              <SelectContent>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Description *</Label>
            <Textarea placeholder="What's your group about?" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required rows={3} />
          </div>

          <div className="space-y-2">
            <Label>Group Photo</Label>
            <div className="flex gap-2 mb-2">
              <Button type="button" size="sm" variant={imageMode === "upload" ? "default" : "outline"} onClick={() => setImageMode("upload")}>
                <Upload size={14} className="mr-1" /> Upload
              </Button>
              <Button type="button" size="sm" variant={imageMode === "url" ? "default" : "outline"} onClick={() => setImageMode("url")}>
                <Link size={14} className="mr-1" /> URL
              </Button>
            </div>
            {imageMode === "upload" ? (
              <div>
                <Input type="file" accept="image/*" onChange={handleFileChange} />
                {imagePreview && <img src={imagePreview} alt="Preview" className="mt-2 w-full h-32 object-cover rounded-lg" />}
              </div>
            ) : (
              <div>
                <Input placeholder="https://example.com/image.jpg" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} />
                {form.image_url && <img src={form.image_url} alt="Preview" className="mt-2 w-full h-32 object-cover rounded-lg" />}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Price (₦) *</Label>
              <Input type="number" placeholder="5000" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label>Members Count</Label>
              <Input type="number" placeholder="500" value={form.members_count} onChange={(e) => setForm({ ...form, members_count: e.target.value })} />
            </div>
          </div>

          <div className="space-y-2">
            <Label>WhatsApp Group Link *</Label>
            <Input placeholder="https://chat.whatsapp.com/..." value={form.whatsapp_link} onChange={(e) => setForm({ ...form, whatsapp_link: e.target.value })} required />
          </div>

          <Button type="submit" className="w-full" disabled={loading || !form.category_id}>
            {loading ? "Listing..." : `List Group (${listingCost} credits)`}
          </Button>
        </form>
      </div>
      <ThemedBottomNav />
    </div>
  );
};

export default CreateListing;
