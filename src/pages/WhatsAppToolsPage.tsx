import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import ThemedTopBar from "@/components/themed/ThemedTopBar";
import ThemedBottomNav from "@/components/themed/ThemedBottomNav";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link, QrCode, Copy, ExternalLink, MessageCircle } from "lucide-react";
import qrcode from "qrcode-generator";
import SEO from "@/components/SEO";

const WhatsAppTools = () => {
  const { user } = useAuth();
  
  // Link Generator
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [generatedLink, setGeneratedLink] = useState("");
  
  // QR Code
  const [qrText, setQrText] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");

  const generateLink = () => {
    const cleanPhone = phone.replace(/\D/g, "");
    if (!cleanPhone) { toast({ title: "Enter a phone number", variant: "destructive" }); return; }
    const link = `https://wa.me/${cleanPhone}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
    setGeneratedLink(link);
  };

  const generateQR = () => {
    if (!qrText) { toast({ title: "Enter text or URL", variant: "destructive" }); return; }
    const qr = qrcode(0, "M");
    qr.addData(qrText);
    qr.make();
    setQrDataUrl(qr.createDataURL(6, 0));
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied! ✅" });
  };

  return (
    <>
      <SEO title={`WhatsApp Tools – AI Ad Scripts & Copy`} description={`Generate WhatsApp ad scripts, marketing copy and AI-powered promotional content.`} />
      <div className="min-h-screen bg-background pb-20">
      <ThemedTopBar />
      <div className="p-4">
        <h1 className="text-xl font-bold mb-1">WhatsApp Tools</h1>
        <p className="text-xs text-muted-foreground mb-4">Free tools for your WhatsApp business</p>

        <Tabs defaultValue="link" className="w-full">
          <TabsList className="grid grid-cols-2 w-full">
            <TabsTrigger value="link"><Link size={14} className="mr-1" /> Link Generator</TabsTrigger>
            <TabsTrigger value="qr"><QrCode size={14} className="mr-1" /> QR Code</TabsTrigger>
          </TabsList>

          <TabsContent value="link" className="space-y-4 mt-4">
            <Card className="p-4 space-y-3">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <MessageCircle size={16} className="text-primary" /> WhatsApp Link Generator
              </h3>
              <div className="space-y-2">
                <Label className="text-xs">Phone Number (with country code)</Label>
                <Input placeholder="2348139044595" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Pre-filled Message (optional)</Label>
                <Textarea placeholder="Hi! I'm interested in..." value={message} onChange={(e) => setMessage(e.target.value)} rows={3} />
              </div>
              <Button onClick={generateLink} className="w-full">Generate WhatsApp Link</Button>

              {generatedLink && (
                <div className="bg-muted rounded-lg p-3 space-y-2">
                  <p className="text-xs font-mono break-all">{generatedLink}</p>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => copyToClipboard(generatedLink)}>
                      <Copy size={12} className="mr-1" /> Copy
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => window.open(generatedLink, "_blank")}>
                      <ExternalLink size={12} className="mr-1" /> Open
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          </TabsContent>

          <TabsContent value="qr" className="space-y-4 mt-4">
            <Card className="p-4 space-y-3">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <QrCode size={16} className="text-primary" /> QR Code Generator
              </h3>
              <div className="space-y-2">
                <Label className="text-xs">Enter URL, WhatsApp Link or Text</Label>
                <Input placeholder="https://chat.whatsapp.com/..." value={qrText} onChange={(e) => setQrText(e.target.value)} />
              </div>
              <Button onClick={generateQR} className="w-full">Generate QR Code</Button>

              {qrDataUrl && (
                <div className="flex flex-col items-center bg-white rounded-lg p-6">
                  <img src={qrDataUrl} alt="QR Code" className="w-48 h-48" />
                  <p className="text-xs text-muted-foreground mt-2">Scan with your phone camera</p>
                  <Button size="sm" variant="outline" className="mt-2" onClick={() => {
                    const a = document.createElement("a");
                    a.href = qrDataUrl;
                    a.download = "qr-code.png";
                    a.click();
                  }}>
                    Download QR
                  </Button>
                </div>
              )}
            </Card>
          </TabsContent>
        </Tabs>
      </div>
      <ThemedBottomNav />
    </div>
    </>
  );
};

export default WhatsAppTools;
