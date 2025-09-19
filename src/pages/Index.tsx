
import { useState, useEffect } from "react";
import Header from "@/components/Header";
import HeroSection from "@/components/HeroSection";
import WhatsAppCopyGenerator from "@/components/WhatsAppCopyGenerator";
import WhatsAppCopyOutput from "@/components/WhatsAppCopyOutput";
import SavedScripts from "@/components/SavedScripts";
import { formatDate } from "@/lib/adScribeUtils";
import { Separator } from "@/components/ui/separator";
import { Toaster } from "@/components/ui/toaster";

interface SavedScript {
  id: string;
  content: string;
  date: string;
  title: string;
}

const Index = () => {
  const [currentCopy, setCurrentCopy] = useState<string>("");
  const [savedScripts, setSavedScripts] = useState<SavedScript[]>([]);

  // Load saved scripts from localStorage on component mount
  useEffect(() => {
    const storedScripts = localStorage.getItem("btvWhatsAppCopies");
    if (storedScripts) {
      try {
        setSavedScripts(JSON.parse(storedScripts));
      } catch (e) {
        console.error("Error loading saved copies:", e);
      }
    }
  }, []);

  // Save scripts to localStorage whenever savedScripts changes
  useEffect(() => {
    if (savedScripts.length > 0) {
      localStorage.setItem("btvWhatsAppCopies", JSON.stringify(savedScripts));
    }
  }, [savedScripts]);

  const handleCopyGenerated = (copy: string) => {
    setCurrentCopy(copy);
    window.scrollTo({
      top: document.body.scrollHeight,
      behavior: "smooth",
    });
  };

  const handleSaveCopy = () => {
    if (!currentCopy) return;

    const newScript: SavedScript = {
      id: Date.now().toString(),
      content: currentCopy,
      date: formatDate(new Date()),
      title: `WhatsApp Copy - ${new Date().toLocaleDateString()}`,
    };

    setSavedScripts((prev) => [newScript, ...prev]);
  };

  const handleDeleteScript = (id: string) => {
    setSavedScripts((prev) => prev.filter((script) => script.id !== id));
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Hero Section */}
      <HeroSection />

      {/* Main Content */}
      <main className="flex-1 container py-12" id="copy-generator">
        <div className="grid lg:grid-cols-2 gap-8">
          <div>
            <div className="sticky top-8">
              <WhatsAppCopyGenerator onCopyGenerated={handleCopyGenerated} />
            </div>
          </div>

          <div className="space-y-6">
            {currentCopy && (
              <WhatsAppCopyOutput 
                copy={currentCopy} 
                onSave={handleSaveCopy} 
              />
            )}
            
            {savedScripts.length > 0 && (
              <>
                <Separator className="my-8" />
                <div className="bg-card rounded-lg p-6 border">
                  <h3 className="text-lg font-semibold mb-4 text-whatsapp">Saved Copies Library</h3>
                  <SavedScripts 
                    scripts={savedScripts} 
                    onDeleteScript={handleDeleteScript}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-gradient-to-r from-whatsapp to-whatsapp-dark text-white py-8">
        <div className="container">
          <div className="grid md:grid-cols-3 gap-8">
            <div>
              <h4 className="font-bold text-lg mb-4">BTV WhatsApp Copy Generator</h4>
              <p className="text-sm text-white/80">
                Create high-converting WhatsApp sales copies that drive results for your TV campaigns.
              </p>
            </div>
            <div>
              <h4 className="font-bold text-lg mb-4">Quick Links</h4>
              <ul className="space-y-2 text-sm text-white/80">
                <li>• 2000+ Copy Templates</li>
                <li>• WhatsApp Integration</li>
                <li>• Save & Organize Copies</li>
                <li>• BTV Quality Standards</li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-lg mb-4">Contact Support</h4>
              <div className="space-y-2 text-sm">
                <p className="text-white/80">WhatsApp Business Support:</p>
                <p className="font-bold text-lg">08139044595</p>
                <button 
                  onClick={() => window.open('https://wa.me/2348139044595?text=Hi! I need help with the WhatsApp Copy Generator.', '_blank')}
                  className="bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg transition-colors"
                >
                  Chat Now
                </button>
              </div>
            </div>
          </div>
          <div className="border-t border-white/20 mt-8 pt-6 text-center text-sm text-white/80">
            <p>© 2025 BTV WhatsApp Copy Generator | Powered by BethelingcoVibe TV | Create high-converting sales copies in seconds</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
