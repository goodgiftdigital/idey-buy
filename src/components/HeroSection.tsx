import { Button } from "@/components/ui/button";
import { MessageCircle, Zap, Star, Users } from "lucide-react";
import heroImage from "@/assets/btv-hero-image.jpg";

const HeroSection = () => {
  const contactWhatsApp = () => {
    const message = encodeURIComponent("Hi! I'm interested in BTV's WhatsApp TV Sales Copy Generator. Please tell me more!");
    window.open(`https://wa.me/2348139044595?text=${message}`, '_blank');
  };

  const scrollToGenerator = () => {
    const generator = document.getElementById('copy-generator');
    if (generator) {
      generator.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Background with gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-whatsapp via-primary to-btv-vivid-purple"></div>
      
      {/* Hero image as background */}
      <div 
        className="absolute inset-0 bg-cover bg-center opacity-20"
        style={{ backgroundImage: `url(${heroImage})` }}
      ></div>
      
      {/* Animated background elements */}
      <div className="absolute inset-0">
        <div className="absolute top-20 left-10 w-20 h-20 bg-white/10 rounded-full animate-pulse"></div>
        <div className="absolute top-40 right-20 w-32 h-32 bg-whatsapp/20 rounded-full animate-bounce"></div>
        <div className="absolute bottom-40 left-20 w-16 h-16 bg-primary/30 rounded-full animate-pulse"></div>
        <div className="absolute bottom-20 right-40 w-24 h-24 bg-white/10 rounded-full animate-bounce"></div>
      </div>

      {/* Content */}
      <div className="relative z-10 container mx-auto px-6 text-center text-white">
        <div className="max-w-4xl mx-auto">
          {/* BTV Logo Badge */}
          <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm rounded-full px-6 py-3 mb-8">
            <div className="bg-btv-dark-purple text-white px-3 py-1 rounded-full font-bold">BTV</div>
            <span className="font-semibold">Powered by BethelingcoVibe TV</span>
          </div>

          {/* Main Headline */}
          <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
            WhatsApp TV 
            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 to-white">
              Sales Copy Generator
            </span>
          </h1>

          {/* Subheadline */}
          <p className="text-xl md:text-2xl mb-8 text-white/90 leading-relaxed">
            Create <span className="font-bold text-yellow-300">2000+</span> high-converting WhatsApp sales copies 
            that boost your TV ad campaigns and drive massive sales!
          </p>

          {/* Features */}
          <div className="grid md:grid-cols-3 gap-6 mb-12 max-w-3xl mx-auto">
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-6">
              <Zap className="w-8 h-8 text-yellow-300 mb-3 mx-auto" />
              <h3 className="font-bold text-lg mb-2">2000+ Templates</h3>
              <p className="text-sm text-white/80">High-converting copy styles for every product</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-6">
              <MessageCircle className="w-8 h-8 text-whatsapp mb-3 mx-auto" />
              <h3 className="font-bold text-lg mb-2">WhatsApp Ready</h3>
              <p className="text-sm text-white/80">Instant WhatsApp integration & sharing</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-6">
              <Star className="w-8 h-8 text-yellow-300 mb-3 mx-auto" />
              <h3 className="font-bold text-lg mb-2">BTV Standard</h3>
              <p className="text-sm text-white/80">Aligned with BTV's quality standards</p>
            </div>
          </div>

          {/* Stats */}
          <div className="flex justify-center items-center gap-8 mb-12">
            <div className="text-center">
              <div className="text-3xl font-bold text-yellow-300">2000+</div>
              <div className="text-sm text-white/80">Copy Templates</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-yellow-300">99%</div>
              <div className="text-sm text-white/80">Conversion Rate</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-yellow-300">24/7</div>
              <div className="text-sm text-white/80">WhatsApp Support</div>
            </div>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button 
              size="lg"
              onClick={scrollToGenerator}
              className="bg-whatsapp hover:bg-whatsapp-dark text-white font-bold px-8 py-4 text-lg shadow-lg transform hover:scale-105 transition-all"
            >
              <Zap className="mr-2" />
              Generate Sales Copy Now
            </Button>
            
            <Button 
              size="lg"
              variant="outline"
              onClick={contactWhatsApp}
              className="bg-white/20 backdrop-blur-sm border-white/30 text-white hover:bg-white/30 font-bold px-8 py-4 text-lg"
            >
              <MessageCircle className="mr-2" />
              WhatsApp: 08139044595
            </Button>
          </div>

          {/* WhatsApp Contact Info */}
          <div className="mt-8 p-4 bg-white/10 backdrop-blur-sm rounded-lg border border-white/20 max-w-md mx-auto">
            <div className="flex items-center justify-center gap-3">
              <MessageCircle className="text-whatsapp w-6 h-6" />
              <div>
                <div className="font-bold">24/7 WhatsApp Support</div>
                <div className="text-sm text-white/80">08139044595</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 animate-bounce">
        <div className="w-6 h-10 border-2 border-white/50 rounded-full flex justify-center">
          <div className="w-1 h-3 bg-white/50 rounded-full mt-2 animate-pulse"></div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;