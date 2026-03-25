import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Download, X } from "lucide-react";

const InstallPrompt = () => {
  const [show, setShow] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (localStorage.getItem("install-dismissed")) return;
    
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches;
    if (isStandalone) return;

    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShow(true);
    };
    window.addEventListener("beforeinstallprompt", handler);

    // For iOS - show custom message
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    if (isIOS && !isStandalone) {
      setTimeout(() => setShow(true), 3000);
    }

    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
    }
    setShow(false);
  };

  const handleDismiss = () => {
    setShow(false);
    setDismissed(true);
    localStorage.setItem("install-dismissed", "true");
  };

  if (!show || dismissed) return null;

  return (
    <div className="fixed bottom-20 left-4 right-4 z-[100] bg-card border-2 border-accent rounded-2xl p-4 shadow-xl animate-slide-up">
      <button onClick={handleDismiss} className="absolute top-2 right-2 text-muted-foreground">
        <X size={16} />
      </button>
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shrink-0">
          <Download className="text-white" size={20} />
        </div>
        <div className="flex-1">
          <h3 className="font-bold text-sm">Install I Dey Buy App</h3>
          <p className="text-xs text-muted-foreground">Get the full app experience on your phone</p>
        </div>
      </div>
      <Button onClick={handleInstall} className="w-full mt-3 bg-gradient-to-r from-primary to-accent text-white">
        <Download size={14} className="mr-1" /> Install App
      </Button>
    </div>
  );
};

export default InstallPrompt;
