
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/use-toast";
import { generateAdScript } from "@/lib/adScribeUtils";

interface AdScribeFormProps {
  onScriptGenerated: (script: string) => void;
}

const AdScribeForm = ({ onScriptGenerated }: AdScribeFormProps) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [formData, setFormData] = useState({
    productName: "",
    targetAudience: "",
    adDuration: "30",
    keyBenefits: "",
    toneStyle: "professional",
    callToAction: "",
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsGenerating(true);

    try {
      // Validate form data
      if (!formData.productName.trim()) {
        toast({
          title: "Missing information",
          description: "Please provide a product name.",
          variant: "destructive",
        });
        setIsGenerating(false);
        return;
      }

      // Generate script
      const generatedScript = await generateAdScript(formData);
      onScriptGenerated(generatedScript);
      
      toast({
        title: "Ad script generated!",
        description: "Your BTV ad script has been created successfully.",
      });
    } catch (error) {
      console.error("Error generating script:", error);
      toast({
        title: "Generation failed",
        description: "Failed to generate the ad script. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Card className="p-6">
      <h2 className="text-xl font-bold mb-4 text-btv-vivid-purple">Create New Ad Script</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="productName">Product/Service Name</Label>
          <Input
            id="productName"
            name="productName"
            placeholder="Enter product or service name"
            value={formData.productName}
            onChange={handleChange}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="targetAudience">Target Audience</Label>
          <Input
            id="targetAudience"
            name="targetAudience"
            placeholder="E.g., Parents aged 30-45, Tech enthusiasts"
            value={formData.targetAudience}
            onChange={handleChange}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="adDuration">Ad Duration</Label>
          <Select
            value={formData.adDuration}
            onValueChange={(value) => handleSelectChange("adDuration", value)}
          >
            <SelectTrigger id="adDuration">
              <SelectValue placeholder="Select Duration" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="15">15 seconds</SelectItem>
              <SelectItem value="30">30 seconds</SelectItem>
              <SelectItem value="45">45 seconds</SelectItem>
              <SelectItem value="60">60 seconds</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="keyBenefits">Key Benefits/Features</Label>
          <Textarea
            id="keyBenefits"
            name="keyBenefits"
            placeholder="List key selling points, separated by commas"
            value={formData.keyBenefits}
            onChange={handleChange}
            rows={3}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="toneStyle">Tone & Style</Label>
          <Select
            value={formData.toneStyle}
            onValueChange={(value) => handleSelectChange("toneStyle", value)}
          >
            <SelectTrigger id="toneStyle">
              <SelectValue placeholder="Select Tone" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="professional">Professional</SelectItem>
              <SelectItem value="friendly">Friendly & Warm</SelectItem>
              <SelectItem value="humorous">Humorous</SelectItem>
              <SelectItem value="dramatic">Dramatic</SelectItem>
              <SelectItem value="inspirational">Inspirational</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="callToAction">Call to Action</Label>
          <Input
            id="callToAction"
            name="callToAction"
            placeholder="E.g., Visit our website, Call now, etc."
            value={formData.callToAction}
            onChange={handleChange}
          />
        </div>

        <Button 
          type="submit" 
          className="w-full bg-btv-purple hover:bg-btv-vivid-purple"
          disabled={isGenerating}
        >
          {isGenerating ? "Generating..." : "Generate Ad Script"}
        </Button>
      </form>
    </Card>
  );
};

export default AdScribeForm;
