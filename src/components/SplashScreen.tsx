import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import logo from "@/assets/logo.jpg";

const SplashScreen = () => {
  const [visible, setVisible] = useState(true);
  const { loading } = useAuth();

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 2500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!loading) {
      const timer = setTimeout(() => setVisible(false), 500);
      return () => clearTimeout(timer);
    }
  }, [loading]);

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-gradient-to-br from-primary via-primary to-accent transition-opacity duration-500">
      <img src={logo} alt="I Dey Buy WhatsApp" className="w-28 h-28 rounded-3xl shadow-2xl mb-6 animate-fade-in" />
      <h1 className="text-white text-2xl font-extrabold animate-fade-in">I Dey Buy WhatsApp</h1>
      <p className="text-white/70 text-sm mt-2 animate-fade-in">Lagos #1 WhatsApp Group Marketplace</p>
      <div className="mt-8 w-12 h-1 bg-white/30 rounded-full overflow-hidden">
        <div className="h-full bg-white rounded-full animate-shimmer" style={{ width: '50%', backgroundSize: '200% 100%', backgroundImage: 'linear-gradient(90deg, transparent, white, transparent)' }} />
      </div>
    </div>
  );
};

export default SplashScreen;
