import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import logo from "@/assets/logo.jpg";
import { MessageCircle, Shield, Star, Users, Zap, TrendingUp, ArrowRight, Wallet, Share2, Download } from "lucide-react";

const LandingPage = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [showInstall, setShowInstall] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    if (!loading && user) {
      navigate("/home");
      return;
    }
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstall(true);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, [user, loading]);

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      setShowInstall(false);
    }
  };

  const features = [
    { icon: <MessageCircle size={24} />, title: "Buy WhatsApp Groups", desc: "Browse premium groups for business, entertainment & more" },
    { icon: <TrendingUp size={24} />, title: "Sell Your Groups", desc: "List your WhatsApp groups and earn money" },
    { icon: <Star size={24} />, title: "Featured Listings", desc: "Promote your group with featured placement" },
    { icon: <Shield size={24} />, title: "Secure Transactions", desc: "Credit-based system with verified sellers" },
    { icon: <Wallet size={24} />, title: "Credit Wallet", desc: "Fund & manage your credits for transactions" },
    { icon: <Share2 size={24} />, title: "Share & Earn", desc: "Earn credits by sharing listings with friends" },
  ];

  const categories = [
    { name: "Business & Finance", icon: "💼", desc: "Trading, investment & business groups" },
    { name: "Entertainment", icon: "🎬", desc: "Movies, music, comedy & fun groups" },
    { name: "Education & Tech", icon: "📚", desc: "Learning, coding & tech communities" },
    { name: "Religion & Community", icon: "🕌", desc: "Faith-based & community groups" },
  ];

  if (loading) {
    return (
      <div className="splash-screen">
        <img src={logo} alt="I Dey Buy WhatsApp" className="w-32 h-32 rounded-3xl shadow-2xl mb-4 animate-fade-in" />
        <h1 className="text-white text-2xl font-bold animate-fade-in">I Dey Buy WhatsApp</h1>
        <p className="text-white/80 text-sm mt-2 animate-fade-in">Lagos #1 WhatsApp Marketplace</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Install Banner */}
      {showInstall && (
        <div className="bg-gradient-to-r from-primary to-accent text-foreground px-4 py-3 flex items-center justify-between animate-slide-up">
          <div className="flex items-center gap-2">
            <Download size={16} />
            <span className="text-sm font-medium">Install our app for the best experience!</span>
          </div>
          <Button size="sm" variant="secondary" onClick={handleInstall}>Install</Button>
        </div>
      )}

      {/* Hero Section */}
      <header className="relative overflow-hidden">
        <div className="bg-gradient-to-br from-primary via-primary to-accent/80 text-primary-foreground">
          <nav className="flex items-center justify-between px-4 py-4">
            <div className="flex items-center gap-2">
              <img src={logo} alt="Logo" className="w-10 h-10 rounded-xl" />
              <span className="font-bold text-lg">I Dey Buy</span>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => navigate("/auth")}>
                Sign In
              </Button>
            </div>
          </nav>

          <div className="px-6 py-12 text-center">
            <Badge className="bg-accent text-accent-foreground mb-4 text-xs px-3 py-1">
              🔥 Lagos #1 WhatsApp Marketplace
            </Badge>
            <h1 className="text-3xl md:text-5xl font-extrabold leading-tight mb-4">
              Buy & Sell<br />
              <span className="text-accent">WhatsApp Groups</span>
            </h1>
            <p className="text-primary-foreground/80 text-sm md:text-base max-w-md mx-auto mb-6">
              Nigeria's largest marketplace for WhatsApp group trading. Find premium groups for your business or sell yours for profit.
            </p>
            <div className="flex gap-3 justify-center">
              <Button size="lg" className="bg-accent text-accent-foreground hover:bg-accent/90 font-bold shadow-lg" onClick={() => navigate("/auth")}>
                Get Started Free <ArrowRight size={18} className="ml-1" />
              </Button>
              <Button size="lg" variant="outline" className="border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10" onClick={() => navigate("/auth")}>
                Browse Groups
              </Button>
            </div>
            <p className="text-xs text-primary-foreground/60 mt-4">🎁 Get 5 free credits when you sign up!</p>
          </div>

          {/* Wave separator */}
          <svg viewBox="0 0 1440 100" className="w-full" fill="hsl(var(--background))">
            <path d="M0,60 C360,100 720,0 1440,60 L1440,100 L0,100 Z" />
          </svg>
        </div>
      </header>

      {/* Stats */}
      <section className="px-6 -mt-4 relative z-10">
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-card rounded-xl p-4 text-center border shadow-sm">
            <p className="text-2xl font-bold text-primary">100+</p>
            <p className="text-xs text-muted-foreground">Groups Listed</p>
          </div>
          <div className="bg-card rounded-xl p-4 text-center border shadow-sm">
            <p className="text-2xl font-bold text-accent">500+</p>
            <p className="text-xs text-muted-foreground">Active Users</p>
          </div>
          <div className="bg-card rounded-xl p-4 text-center border shadow-sm">
            <p className="text-2xl font-bold text-primary">Lagos</p>
            <p className="text-xs text-muted-foreground">Based</p>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="px-6 py-10">
        <h2 className="text-xl font-bold mb-1">Browse Categories</h2>
        <p className="text-sm text-muted-foreground mb-4">Find the perfect WhatsApp group for you</p>
        <div className="grid grid-cols-2 gap-3">
          {categories.map((cat) => (
            <div key={cat.name} className="bg-card border rounded-xl p-4 hover:border-accent transition-colors cursor-pointer" onClick={() => navigate("/auth")}>
              <span className="text-3xl mb-2 block">{cat.icon}</span>
              <h3 className="font-bold text-sm">{cat.name}</h3>
              <p className="text-xs text-muted-foreground mt-1">{cat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="px-6 py-10 bg-muted/50">
        <h2 className="text-xl font-bold mb-1">Why Choose Us?</h2>
        <p className="text-sm text-muted-foreground mb-6">Everything you need to trade WhatsApp groups</p>
        <div className="grid grid-cols-2 gap-4">
          {features.map((f) => (
            <div key={f.title} className="bg-card rounded-xl p-4 border">
              <div className="text-primary mb-2">{f.icon}</div>
              <h3 className="font-bold text-sm">{f.title}</h3>
              <p className="text-xs text-muted-foreground mt-1">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="px-6 py-10">
        <h2 className="text-xl font-bold mb-6 text-center">How It Works</h2>
        <div className="space-y-4">
          {[
            { step: "1", title: "Sign Up Free", desc: "Create your account and get 5 free credits" },
            { step: "2", title: "List or Browse", desc: "List your group or browse available groups" },
            { step: "3", title: "Connect & Trade", desc: "Chat with sellers and complete the deal" },
          ].map((s) => (
            <div key={s.step} className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-bold shrink-0">
                {s.step}
              </div>
              <div>
                <h3 className="font-bold text-sm">{s.title}</h3>
                <p className="text-xs text-muted-foreground">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 py-12 bg-gradient-to-br from-primary to-accent text-white text-center rounded-t-3xl">
        <h2 className="text-2xl font-bold mb-2">Ready to Start Trading?</h2>
        <p className="text-white/80 text-sm mb-6">Join thousands of Lagos entrepreneurs on I Dey Buy WhatsApp</p>
        <Button size="lg" className="bg-white text-primary hover:bg-white/90 font-bold" onClick={() => navigate("/auth")}>
          Create Free Account <ArrowRight size={18} className="ml-1" />
        </Button>
      </section>

      {/* Footer */}
      <footer className="bg-foreground text-background px-6 py-8">
        <div className="flex items-center gap-2 mb-4">
          <img src={logo} alt="Logo" className="w-8 h-8 rounded-lg" />
          <span className="font-bold">I Dey Buy WhatsApp</span>
        </div>
        <p className="text-sm opacity-70 mb-4">Nigeria's #1 WhatsApp Group Marketplace. Buy, sell, and trade WhatsApp groups securely.</p>
        <div className="flex gap-4 text-xs opacity-60">
          <span>© 2025 I Dey Buy WhatsApp</span>
          <span>Lagos, Nigeria</span>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
