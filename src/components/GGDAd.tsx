import { useEffect, useRef } from "react";

const GGDAd = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const k = "ak_0c34b9b8adcc4557a2aa51310258cd52";
    const u = "https://ffxpsfogmxjterorefrf.supabase.co/functions/v1/serve-ads";
    let ads: any[] = [];
    let i = 0;
    let interval: ReturnType<typeof setInterval>;

    const track = (id: string, tp: string) => {
      fetch(u, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ad_id: id, event_type: tp, api_key: k, referrer: location.href }),
      }).catch(() => {});
    };

    const show = () => {
      if (!ads.length || !containerRef.current) return;
      const ad = ads[i];
      track(ad.id, "impression");
      containerRef.current.innerHTML = `
        <div style="max-width:100%;margin:10px auto;border-radius:12px;overflow:hidden;box-shadow:0 4px 16px rgba(0,0,0,.12);font-family:system-ui;cursor:pointer;background:#fff" onclick="window.open('${ad.target_url}','_blank')">
          ${ad.image_url ? `<img src="${ad.image_url}" style="width:100%;display:block" alt="${ad.title}">` : ""}
          <div style="padding:10px 14px"><h3 style="margin:0;font-size:15px;font-weight:700">${ad.title}</h3>
          ${ad.description ? `<p style="margin:4px 0 0;font-size:12px;color:#666">${ad.description}</p>` : ""}
          </div><div style="background:#f9f9f9;padding:3px;text-align:center;font-size:9px;color:#bbb">Ad by GGD Network</div></div>`;
      i = (i + 1) % ads.length;
    };

    fetch(`${u}?api_key=${k}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.ads?.length) { ads = d.ads; show(); }
      })
      .catch(() => {});

    interval = setInterval(show, 8000);
    return () => clearInterval(interval);
  }, []);

  return <div ref={containerRef} className="mx-4 my-2" />;
};

export default GGDAd;
