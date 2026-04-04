import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/contexts/ThemeContext";

const GGDAd = () => {
  const { theme } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const [ads, setAds] = useState<any[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [apiKey, setApiKey] = useState("");

  useEffect(() => {
    const loadApiKey = async () => {
      const { data } = await supabase
        .from("admin_settings")
        .select("value")
        .eq("key", "ggd_api_key")
        .maybeSingle();
      if (data?.value) {
        setApiKey(data.value);
      }
    };
    loadApiKey();
  }, []);

  useEffect(() => {
    if (!apiKey) return;
    const url = "https://qpkikianewdbqusrljdq.supabase.co/functions/v1/ad-network-api";
    fetch(`${url}?api_key=${apiKey}&limit=10`)
      .then((r) => r.json())
      .then((d) => { if (d.ads?.length) setAds(d.ads); })
      .catch(() => {});
  }, [apiKey]);

  useEffect(() => {
    if (ads.length === 0) return;
    const interval = setInterval(() => {
      setCurrentIdx((prev) => (prev + 1) % ads.length);
    }, 8000);
    return () => clearInterval(interval);
  }, [ads]);

  useEffect(() => {
    if (ads.length === 0 || !apiKey) return;
    const ad = ads[currentIdx];
    const url = "https://qpkikianewdbqusrljdq.supabase.co/functions/v1/ad-network-api";
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": apiKey },
      body: JSON.stringify({ ad_id: ad.id, event_type: "impression" }),
    }).catch(() => {});
  }, [currentIdx, ads, apiKey]);

  if (ads.length === 0) return null;

  const ad = ads[currentIdx];
  const isDark = theme === "midnight-dark";

  const trackClick = () => {
    const url = "https://qpkikianewdbqusrljdq.supabase.co/functions/v1/ad-network-api";
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": apiKey },
      body: JSON.stringify({ ad_id: ad.id, event_type: "click" }),
    }).catch(() => {});
    window.open(ad.target_url, "_blank");
  };

  return (
    <div className="mx-4 my-3">
      <div
        onClick={trackClick}
        className={`rounded-xl overflow-hidden cursor-pointer border transition-all hover:shadow-lg ${
          isDark ? "bg-card border-border/50" : "bg-card border-border"
        }`}
      >
        {ad.image_url && (
          <img src={ad.image_url} alt={ad.title} className="w-full h-32 object-cover" loading="lazy" />
        )}
        <div className="p-3">
          <h3 className="font-bold text-sm line-clamp-1">{ad.title}</h3>
          {ad.description && <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{ad.description}</p>}
        </div>
        <div className="bg-muted px-3 py-1 text-center">
          <span className="text-[9px] text-muted-foreground">Ad by GGD Network</span>
        </div>
      </div>
    </div>
  );
};

export default GGDAd;
