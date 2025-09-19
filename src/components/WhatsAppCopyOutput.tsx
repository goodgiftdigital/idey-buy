import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MessageCircle, Copy, Share, Heart, Send } from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";

interface WhatsAppCopyOutputProps {
  copy: string;
  onSave: () => void;
}

const WhatsAppCopyOutput = ({ copy, onSave }: WhatsAppCopyOutputProps) => {
  const [copied, setCopied] = useState(false);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(copy);
    setCopied(true);
    toast({
      title: "Copied to clipboard",
      description: "WhatsApp copy ready to use!",
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSave = () => {
    onSave();
    toast({
      title: "Copy saved!",
      description: "Your WhatsApp copy has been saved to your library.",
    });
  };

  const sendToWhatsApp = () => {
    const encodedText = encodeURIComponent(copy);
    const whatsappUrl = `https://wa.me/2348139044595?text=${encodedText}`;
    window.open(whatsappUrl, '_blank');
    toast({
      title: "Opening WhatsApp",
      description: "Redirecting to WhatsApp with your copy.",
    });
  };

  const shareViaWhatsApp = () => {
    const shareText = `Check out this amazing product! 🔥\n\n${copy}`;
    const encodedText = encodeURIComponent(shareText);
    const whatsappUrl = `https://wa.me/?text=${encodedText}`;
    window.open(whatsappUrl, '_blank');
  };

  if (!copy) {
    return null;
  }

  return (
    <Card className="p-6 mt-6 animate-fade-in border border-whatsapp/20">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <MessageCircle size={20} className="text-whatsapp" />
          <h2 className="text-xl font-bold text-whatsapp">Generated WhatsApp Copy</h2>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={copyToClipboard}
            className={cn(copied ? "bg-green-100 text-green-800" : "")}
          >
            <Copy className="mr-2 h-4 w-4" />
            {copied ? "Copied" : "Copy"}
          </Button>
          <Button 
            variant="outline"
            size="sm" 
            onClick={shareViaWhatsApp}
            className="text-whatsapp border-whatsapp hover:bg-whatsapp-light"
          >
            <Share className="mr-2 h-4 w-4" />
            Share
          </Button>
          <Button 
            size="sm" 
            onClick={handleSave}
            className="bg-whatsapp hover:bg-whatsapp-dark"
          >
            <Heart className="mr-2 h-4 w-4" />
            Save
          </Button>
        </div>
      </div>

      {/* WhatsApp-style message preview */}
      <div className="bg-gradient-to-br from-whatsapp-light to-background p-6 rounded-lg border border-whatsapp/30 shadow-inner">
        <div className="bg-white rounded-lg p-4 shadow-sm border-l-4 border-whatsapp">
          <pre className="whitespace-pre-wrap text-sm leading-relaxed font-sans">{copy}</pre>
        </div>
      </div>

      {/* Action buttons */}
      <div className="mt-4 flex flex-col sm:flex-row gap-3">
        <Button 
          onClick={sendToWhatsApp}
          className="flex-1 bg-whatsapp hover:bg-whatsapp-dark"
        >
          <Send className="mr-2 h-4 w-4" />
          Send to WhatsApp Business (08139044595)
        </Button>
        
        <Button 
          variant="outline"
          onClick={() => {
            const whatsappUrl = `https://wa.me/2348139044595?text=${encodeURIComponent("Hi! I'd like to know more about your products.")}`;
            window.open(whatsappUrl, '_blank');
          }}
          className="flex-1 text-whatsapp border-whatsapp hover:bg-whatsapp-light"
        >
          <MessageCircle className="mr-2 h-4 w-4" />
          Contact Support
        </Button>
      </div>

      <div className="mt-4 text-sm text-muted-foreground text-center">
        <p>
          💡 Tip: Test your copy with different audiences for best results. 
          WhatsApp Business: <span className="font-semibold text-whatsapp">08139044595</span>
        </p>
      </div>
    </Card>
  );
};

export default WhatsAppCopyOutput;