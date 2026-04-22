import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import logo from "@/assets/logo.jpg";
import { MessageCircle, Shield, Star, Users, Zap, TrendingUp, ArrowRight, Search, ShieldCheck, DollarSign, Download } from "lucide-react";
import SEO from "@/components/SEO";

const LandingPage = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [showInstall, setShowInstall] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    if (!loading && user) { navigate("/home"); return; }
    const handler = (e: any) => { e.preventDefault(); setDeferredPrompt(e); setShowInstall(true); };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, [user, loading]);

  const handleInstall = async () => {
    if (deferredPrompt) { deferredPrompt.prompt(); await deferredPrompt.userChoice; setDeferredPrompt(null); setShowInstall(false); }
  };

  const features = [
    { icon: <Search size={24} />, title: "Find Promoters", desc: "Browse verified WhatsApp promoters by niche, price & engagement" },
    { icon: <ShieldCheck size={24} />, title: "Verified & Trusted", desc: "All promoters are manually verified with proof of engagement" },
    { icon: <DollarSign size={24} />, title: "Escrow Payments", desc: "Your money is safe until the promotion is confirmed" },
    { icon: <Star size={24} />, title: "Ratings & Reviews", desc: "See real reviews before booking any promoter" },
    { icon: <Users size={24} />, title: "Bulk Campaigns", desc: "Promote across multiple groups in one go" },
    { icon: <Zap size={24} />, title: "Instant Booking", desc: "Book promotions in 3 simple steps" },
  ];

  const howItWorks = [
    { step: "1", title: "Sign Up Free", desc: "Create your account as a Business or Promoter" },
    { step: "2", title: "Find or List", desc: "Businesses find promoters. Promoters list their groups." },
    { step: "3", title: "Book & Grow", desc: "Book promotions, track delivery, and grow your sales" },
  ];

  if (loading) {
    return (
      <>
        <SEO title={`I Dey Buy WhatsApp – Buy & Sell WhatsApp Groups in Lagos`} description={`Nigeria's #1 WhatsApp group marketplace. Buy, sell and promote WhatsApp groups across Lagos and Nigeria.`} />
        <div className="splash-screen">
        <img src={logo} alt="Idey Buy" className="w-32 h-32 rounded-3xl shadow-2xl mb-4 animate-fade-in" />
        <h1 className="text-white text-2xl font-bold animate-fade-in">Idey Buy</h1>
        <p className="text-white/80 text-sm mt-2 animate-fade-in">WhatsApp Promotion Marketplace</p>
      </div>
      </>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {showInstall && (
        <div className="bg-gradient-to-r from-primary to-accent text-foreground px-4 py-3 flex items-center justify-between animate-slide-up">
          <div className="flex items-center gap-2">
            <Download size={16} />
            <span className="text-sm font-medium">Install Idey Buy for the best experience!</span>
          </div>
          <Button size="sm" variant="secondary" onClick={handleInstall}>Install</Button>
        </div>
      )}

      {/* Hero */}
      <header className="relative overflow-hidden">
        <div className="bg-gradient-to-br from-primary via-primary to-accent/80 text-primary-foreground">
          <nav className="flex items-center justify-between px-4 py-4">
            <div className="flex items-center gap-2">
              <img src={logo} alt="Logo" className="w-10 h-10 rounded-xl" />
              <span className="font-bold text-lg">Idey Buy</span>
            </div>
            <Button size="sm" variant="secondary" onClick={() => navigate("/auth")}>Get Started</Button>
          </nav>

          <div className="px-6 py-12 text-center">
            <Badge className="bg-accent text-accent-foreground mb-4 text-xs px-3 py-1">
              🚀 Nigeria's #1 WhatsApp Promotion Marketplace
            </Badge>
            <h1 className="text-3xl md:text-5xl font-extrabold leading-tight mb-4">
              Find Trusted<br />
              <span className="text-accent">WhatsApp Promoters</span><br />
              for Your Business
            </h1>
            <p className="text-primary-foreground/80 text-sm md:text-base max-w-md mx-auto mb-6">
              Connect with verified WhatsApp group promoters. Grow your sales with targeted promotions to real audiences.
            </p>
            <div className="flex gap-3 justify-center">
              <Button size="lg" className="bg-accent text-accent-foreground hover:bg-accent/90 font-bold shadow-lg" onClick={() => navigate("/auth")}>
                I'm a Business <ArrowRight size={18} className="ml-1" />
              </Button>
              <Button size="lg" variant="outline" className="border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10" onClick={() => navigate("/auth")}>
                I'm a Promoter
              </Button>
            </div>
            <p className="text-xs text-primary-foreground/60 mt-4">🎁 Get 5 free credits when you sign up!</p>
          </div>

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
            <p className="text-xs text-muted-foreground">Promoters</p>
          </div>
          <div className="bg-card rounded-xl p-4 text-center border shadow-sm">
            <p className="text-2xl font-bold text-accent">500+</p>
            <p className="text-xs text-muted-foreground">Businesses</p>
          </div>
          <div className="bg-card rounded-xl p-4 text-center border shadow-sm">
            <p className="text-2xl font-bold text-primary">1M+</p>
            <p className="text-xs text-muted-foreground">Reach</p>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="px-6 py-10">
        <h2 className="text-xl font-bold mb-6 text-center">How Idey Buy Works</h2>
        <div className="space-y-4">
          {howItWorks.map(s => (
            <div key={s.step} className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-bold shrink-0">{s.step}</div>
              <div>
                <h3 className="font-bold text-sm">{s.title}</h3>
                <p className="text-xs text-muted-foreground">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="px-6 py-10 bg-muted/50">
        <h2 className="text-xl font-bold mb-1">Why Choose Idey Buy?</h2>
        <p className="text-sm text-muted-foreground mb-6">Everything you need to grow with WhatsApp promotions</p>
        <div className="grid grid-cols-2 gap-4">
          {features.map(f => (
            <div key={f.title} className="bg-card rounded-xl p-4 border">
              <div className="text-primary mb-2">{f.icon}</div>
              <h3 className="font-bold text-sm">{f.title}</h3>
              <p className="text-xs text-muted-foreground mt-1">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* For Promoters */}
      <section className="px-6 py-10">
        <h2 className="text-xl font-bold mb-1">Are You a WhatsApp Promoter?</h2>
        <p className="text-sm text-muted-foreground mb-4">Monetize your WhatsApp groups and earn from your audience</p>
        <div className="bg-card border rounded-xl p-6 space-y-3">
          <div className="flex items-start gap-3"><ShieldCheck size={20} className="text-primary shrink-0 mt-0.5" /><div><p className="font-bold text-sm">Get Verified</p><p className="text-xs text-muted-foreground">Build trust with a verified badge</p></div></div>
          <div className="flex items-start gap-3"><TrendingUp size={20} className="text-primary shrink-0 mt-0.5" /><div><p className="font-bold text-sm">Grow Your Income</p><p className="text-xs text-muted-foreground">Set your prices and receive bookings</p></div></div>
          <div className="flex items-start gap-3"><MessageCircle size={20} className="text-primary shrink-0 mt-0.5" /><div><p className="font-bold text-sm">Direct Communication</p><p className="text-xs text-muted-foreground">Chat with businesses directly</p></div></div>
          <Button className="w-full mt-2" onClick={() => navigate("/auth")}>
            Become a Promoter <ArrowRight size={16} className="ml-1" />
          </Button>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 py-12 bg-gradient-to-br from-primary to-accent text-white text-center rounded-t-3xl">
        <h2 className="text-2xl font-bold mb-2">Ready to Grow Your Business?</h2>
        <p className="text-white/80 text-sm mb-6">Join Idey Buy and connect with verified WhatsApp promoters today</p>
        <Button size="lg" className="bg-white text-primary hover:bg-white/90 font-bold" onClick={() => navigate("/auth")}>
          Create Free Account <ArrowRight size={18} className="ml-1" />
        </Button>
      </section>

      {/* Footer */}
      <footer className="bg-foreground text-background px-6 py-8">
        <div className="flex items-center gap-2 mb-4">
          <img src={logo} alt="Logo" className="w-8 h-8 rounded-lg" />
          <span className="font-bold">Idey Buy</span>
        </div>
        <p className="text-sm opacity-70 mb-4">Nigeria's #1 WhatsApp Promotion Marketplace. Connect businesses with verified promoters.</p>
        <div className="flex gap-4 text-xs opacity-60">
          <span>© 2025 Idey Buy</span>
          <span>Lagos, Nigeria</span>
        </div>
      </footer>

      {/* JSON-LD */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WebApplication",
        "name": "Idey Buy",
        "description": "Nigeria's #1 WhatsApp Promotion Marketplace. Find trusted promoters for your business.",
        "url": "https://ideybuy.com",
        "applicationCategory": "BusinessApplication",
        "operatingSystem": "Web",
      })}} />
    </div>
  );
};

export default LandingPage;
