import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface Slider {
  id: string;
  title: string;
  description: string | null;
  image_url: string;
  link: string | null;
}

const HomeSlider = () => {
  const [sliders, setSliders] = useState<Slider[]>([]);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const fetch = async () => {
      const now = new Date().toISOString();
      const { data } = await supabase
        .from("sliders")
        .select("*")
        .eq("is_active", true)
        .or(`expires_at.is.null,expires_at.gt.${now}`)
        .order("sort_order", { ascending: true });
      if (data) setSliders(data);
    };
    fetch();
  }, []);

  useEffect(() => {
    if (sliders.length <= 1) return;
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % sliders.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [sliders.length]);

  if (sliders.length === 0) {
    return (
      <div className="mx-4 mt-4 rounded-xl bg-gradient-to-r from-primary to-accent p-6 text-primary-foreground animate-fade-in">
        <h2 className="text-lg font-bold">🚀 Welcome to Idey Buy</h2>
        <p className="text-sm opacity-90 mt-1">Find verified WhatsApp promoters. Grow your business today!</p>
      </div>
    );
  }

  const slide = sliders[current];

  return (
    <div className="relative mx-4 mt-4 rounded-xl overflow-hidden h-40 shadow-lg">
      <img
        src={slide.image_url}
        alt={slide.title}
        className="w-full h-full object-cover"
        onClick={() => slide.link && window.open(slide.link, "_blank")}
        loading="lazy"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent flex flex-col justify-end p-4">
        <h3 className="text-white font-bold text-sm">{slide.title}</h3>
        {slide.description && <p className="text-white/80 text-xs">{slide.description}</p>}
      </div>

      {sliders.length > 1 && (
        <>
          <button
            onClick={() => setCurrent((prev) => (prev - 1 + sliders.length) % sliders.length)}
            className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/30 rounded-full p-1"
          >
            <ChevronLeft className="text-white" size={16} />
          </button>
          <button
            onClick={() => setCurrent((prev) => (prev + 1) % sliders.length)}
            className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/30 rounded-full p-1"
          >
            <ChevronRight className="text-white" size={16} />
          </button>
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
            {sliders.map((_, i) => (
              <div key={i} className={`w-2 h-2 rounded-full transition-colors ${i === current ? "bg-accent" : "bg-white/40"}`} />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default HomeSlider;
