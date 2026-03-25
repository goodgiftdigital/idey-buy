import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/use-toast";

const GGDAdCreator = () => {
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [url, setUrl] = useState("");
  const [img, setImg] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  const k = "ak_0c34b9b8adcc4557a2aa51310258cd52";
  const u = "https://ffxpsfogmxjterorefrf.supabase.co";

  const submit = async () => {
    if (!title || !url) { setMsg("Title and URL required!"); return; }
    setLoading(true);
    try {
      const r = await fetch(`${u}/functions/v1/serve-ads`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create_ad", api_key: k, title, description: desc, target_url: url, image_url: img }),
      });
      const data = await r.json();
      if (data.success) {
        setMsg("Ad submitted successfully! 🎉");
        toast({ title: "Ad submitted! 🎉" });
        setTitle(""); setDesc(""); setUrl(""); setImg("");
      } else {
        setMsg("Error: " + data.error);
      }
    } catch {
      setMsg("Submission failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="p-4 space-y-3">
      <h3 className="font-bold text-sm text-center">📢 Create Your Free Ad</h3>
      <Input placeholder="Ad Title *" value={title} onChange={(e) => setTitle(e.target.value)} />
      <Textarea placeholder="Description" value={desc} onChange={(e) => setDesc(e.target.value)} rows={2} />
      <Input placeholder="Target URL (https://...) *" value={url} onChange={(e) => setUrl(e.target.value)} />
      <Input placeholder="Image URL (optional)" value={img} onChange={(e) => setImg(e.target.value)} />
      <Button onClick={submit} disabled={loading} className="w-full bg-gradient-to-r from-primary to-accent text-white">
        {loading ? "Submitting..." : "Submit Ad"}
      </Button>
      {msg && <p className="text-xs text-center text-muted-foreground">{msg}</p>}
    </Card>
  );
};

export default GGDAdCreator;
