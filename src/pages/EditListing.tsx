import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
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
import { ArrowLeft, Upload, Link } from "lucide-react";

const EditListing = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [imageMode, setImageMode] = useState<"upload" | "url">("url");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [form, setForm] = useState({
    title: "", description: "", category_id: "", whatsapp_link: "",
    price: "", members_count: "", image_url: "",
  });

  useEffect(() => {
    if (!user || !id) { navigate("/auth"); return; }
    const fetch = async () => {
      const [{ data: cats }, { data: listing }] = await Promise.all([
        supabase.from("categories").select("*").order("name"),
        supabase.from("group_listings").select("*").eq("id", id).eq("owner_id", user.id).single(),
      ]);
      setCategories(cats || []);
      if (listing) {
        setForm({
          title: listing.title, description: listing.description,
          category_id: listing.category_id, whatsapp_link: listing.whatsapp_link,
          price: String(listing.price), members_count: String(listing.members_count || ""),
          image_url: listing.image_url || "",
        });
        if (listing.image_url) setImagePreview(listing.image_url);
      } else {
        toast({ title: "Listing not found", variant: "destructive" });
        navigate("/profile");
      }
      setFetching(false);
    };
    fetch();
  }, [user, id]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !id) return;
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

      const { error } = await supabase.from("group_listings").update({
        title: form.title, description: form.description, category_id: form.category_id,
        whatsapp_link: form.whatsapp_link, price: parseFloat(form.price) || 0,
        members_count: parseInt(form.members_count) || 0, image_url: imageUrl || null,
      }).eq("id", id).eq("owner_id", user.id);

      if (error) throw error;
      toast({ title: "Listing updated! ✅" });
      navigate("/profile");
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return <div className="min-h-screen bg-background"><ThemedTopBar /><p className="text-center p-8">Loading...</p><ThemedBottomNav /></div>;

  return (
    <div className="min-h-screen bg-background pb-20">
      <ThemedTopBar />
      <div className="p-4">
        <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-muted-foreground mb-3">
          <ArrowLeft size={16} /> Back
        </button>
        <h1 className="text-xl font-bold mb-4">Edit Listing</h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Group Name *</Label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div className="space-y-2">
            <Label>Category *</Label>
            <Select value={form.category_id} onValueChange={(v) => setForm({ ...form, category_id: v })}>
              <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
              <SelectContent>
                {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Description *</Label>
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required rows={3} />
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
                <Input placeholder="https://..." value={form.image_url} onChange={(e) => { setForm({ ...form, image_url: e.target.value }); setImagePreview(e.target.value); }} />
                {imagePreview && <img src={imagePreview} alt="Preview" className="mt-2 w-full h-32 object-cover rounded-lg" />}
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Price (₦) *</Label>
              <Input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label>Members Count</Label>
              <Input type="number" value={form.members_count} onChange={(e) => setForm({ ...form, members_count: e.target.value })} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>WhatsApp Group Link *</Label>
            <Input value={form.whatsapp_link} onChange={(e) => setForm({ ...form, whatsapp_link: e.target.value })} required />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Saving..." : "Save Changes"}
          </Button>
        </form>
      </div>
      <ThemedBottomNav />
    </div>
  );
};

export default EditListing;
