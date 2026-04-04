import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

export type SiteTheme = "lagos-gold" | "naija-pride" | "midnight-dark";

interface ThemeContextType {
  theme: SiteTheme;
}

const ThemeContext = createContext<ThemeContextType>({ theme: "lagos-gold" });

export const useTheme = () => useContext(ThemeContext);

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setTheme] = useState<SiteTheme>("lagos-gold");

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from("admin_settings")
        .select("value")
        .eq("key", "site_theme")
        .maybeSingle();
      if (data?.value && ["lagos-gold", "naija-pride", "midnight-dark"].includes(data.value)) {
        setTheme(data.value as SiteTheme);
      }
    };
    load();

    const channel = supabase
      .channel("theme-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "admin_settings" }, (payload: any) => {
        if (payload.new?.key === "site_theme") {
          setTheme(payload.new.value as SiteTheme);
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme }}>
      {children}
    </ThemeContext.Provider>
  );
};
