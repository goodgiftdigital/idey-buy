
import { useState, useEffect } from "react";
import Header from "@/components/Header";
import AdScribeForm from "@/components/AdScribeForm";
import AdScriptOutput from "@/components/AdScriptOutput";
import SavedScripts from "@/components/SavedScripts";
import { formatDate, getScriptTitle } from "@/lib/adScribeUtils";
import { Separator } from "@/components/ui/separator";
import { Toaster } from "@/components/ui/toaster";

interface SavedScript {
  id: string;
  content: string;
  date: string;
  title: string;
}

const Index = () => {
  const [currentScript, setCurrentScript] = useState<string>("");
  const [savedScripts, setSavedScripts] = useState<SavedScript[]>([]);

  // Load saved scripts from localStorage on component mount
  useEffect(() => {
    const storedScripts = localStorage.getItem("btvAdScripts");
    if (storedScripts) {
      try {
        setSavedScripts(JSON.parse(storedScripts));
      } catch (e) {
        console.error("Error loading saved scripts:", e);
      }
    }
  }, []);

  // Save scripts to localStorage whenever savedScripts changes
  useEffect(() => {
    if (savedScripts.length > 0) {
      localStorage.setItem("btvAdScripts", JSON.stringify(savedScripts));
    }
  }, [savedScripts]);

  const handleScriptGenerated = (script: string) => {
    setCurrentScript(script);
    window.scrollTo({
      top: document.body.scrollHeight,
      behavior: "smooth",
    });
  };

  const handleSaveScript = () => {
    if (!currentScript) return;

    const newScript: SavedScript = {
      id: Date.now().toString(),
      content: currentScript,
      date: formatDate(new Date()),
      title: getScriptTitle(currentScript),
    };

    setSavedScripts((prev) => [newScript, ...prev]);
  };

  const handleDeleteScript = (id: string) => {
    setSavedScripts((prev) => prev.filter((script) => script.id !== id));
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      <main className="flex-1 container py-8">
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <h2 className="text-2xl font-bold mb-4 text-btv-vivid-purple">BTV Ad Scribe Bot</h2>
            <p className="text-muted-foreground mb-6">
              Create compelling TV advertisements aligned with BTV's business standards.
              Fill in the details below to generate a professional ad script.
            </p>
            <AdScribeForm onScriptGenerated={handleScriptGenerated} />
          </div>

          <div className="space-y-6">
            {currentScript && (
              <AdScriptOutput 
                script={currentScript} 
                onSave={handleSaveScript} 
              />
            )}
            
            {savedScripts.length > 0 && (
              <>
                <Separator className="my-8" />
                <SavedScripts 
                  scripts={savedScripts} 
                  onDeleteScript={handleDeleteScript}
                />
              </>
            )}
          </div>
        </div>
      </main>

      <footer className="bg-btv-dark-purple text-white py-4">
        <div className="container text-center text-sm">
          <p>© 2025 BTV Ad Scribe Bot | Create professional TV advertisements in minutes</p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
