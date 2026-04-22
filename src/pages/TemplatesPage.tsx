import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import ThemedTopBar from "@/components/themed/ThemedTopBar";
import ThemedBottomNav from "@/components/themed/ThemedBottomNav";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { Copy, FileText } from "lucide-react";
import SEO from "@/components/SEO";

const TemplatesPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { navigate("/auth"); return; }
    supabase.from("promotion_templates").select("*").eq("is_active", true).order("category")
      .then(({ data }) => { setTemplates(data || []); setLoading(false); });
  }, [user]);

  const copyTemplate = (content: string) => {
    navigator.clipboard.writeText(content);
    toast({ title: "Template copied! 📋" });
  };

  const categories = [...new Set(templates.map(t => t.category))];

  return (
    <>
      <SEO title={`WhatsApp Promotion Templates`} description={`Ready-made WhatsApp promotion templates for product sales, discounts and event announcements.`} />
      <div className="min-h-screen bg-background pb-20">
      <ThemedTopBar />
      <div className="p-4">
        <h1 className="font-bold text-lg mb-1">Promotion Templates</h1>
        <p className="text-xs text-muted-foreground mb-4">Ready-made ad messages for your promotions</p>

        {loading ? (
          <p className="text-center text-muted-foreground py-8">Loading...</p>
        ) : templates.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <FileText size={40} className="mx-auto mb-2" />
            <p className="text-sm">No templates available yet</p>
          </div>
        ) : (
          categories.map(cat => (
            <div key={cat} className="mb-4">
              <h3 className="font-bold text-sm mb-2">{cat}</h3>
              <div className="space-y-2">
                {templates.filter(t => t.category === cat).map(t => (
                  <Card key={t.id} className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="font-bold text-sm">{t.title}</h4>
                      <Button size="sm" variant="outline" className="text-xs shrink-0" onClick={() => copyTemplate(t.content)}>
                        <Copy size={12} className="mr-1" /> Copy
                      </Button>
                    </div>
                    <pre className="text-xs text-muted-foreground whitespace-pre-wrap bg-muted/50 p-3 rounded-lg font-sans">{t.content}</pre>
                  </Card>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
      <ThemedBottomNav />
    </div>
    </>
  );
};

export default TemplatesPage;
