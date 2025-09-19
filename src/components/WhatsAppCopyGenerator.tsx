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
import { Badge } from "@/components/ui/badge";
import { MessageCircle, Zap, Search } from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import { 
  copyCategories, 
  copyStyles, 
  getTemplatesByCategory, 
  getTemplatesByStyle,
  getRandomTemplate,
  searchTemplates,
  CopyTemplate 
} from "@/lib/whatsappCopyTemplates";

interface WhatsAppCopyGeneratorProps {
  onCopyGenerated: (copy: string) => void;
}

const WhatsAppCopyGenerator = ({ onCopyGenerated }: WhatsAppCopyGeneratorProps) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<CopyTemplate | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [formData, setFormData] = useState({
    productName: "",
    targetAudience: "",
    category: "",
    style: "",
    keyBenefit: "",
    price: "",
    discount: "",
    urgency: "",
    customFields: ""
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Auto-select template when category/style changes
    if (name === "category" && value) {
      const templates = getTemplatesByCategory(value);
      if (templates.length > 0) {
        setSelectedTemplate(templates[0]);
      }
    } else if (name === "style" && value) {
      const templates = getTemplatesByStyle(value);
      if (templates.length > 0) {
        setSelectedTemplate(templates[0]);
      }
    }
  };

  const handleSearch = () => {
    if (searchQuery.trim()) {
      const results = searchTemplates(searchQuery);
      if (results.length > 0) {
        setSelectedTemplate(results[0]);
        toast({
          title: "Template found!",
          description: `Found ${results.length} matching templates.`,
        });
      } else {
        toast({
          title: "No templates found",
          description: "Try different search terms.",
          variant: "destructive",
        });
      }
    }
  };

  const generateRandomTemplate = () => {
    const template = getRandomTemplate();
    setSelectedTemplate(template);
    setFormData(prev => ({
      ...prev,
      category: template.category,
      style: template.style
    }));
  };

  const generateCopy = () => {
    if (!selectedTemplate) {
      toast({
        title: "No template selected",
        description: "Please select a template first.",
        variant: "destructive",
      });
      return;
    }

    if (!formData.productName.trim()) {
      toast({
        title: "Missing product name",
        description: "Please enter your product name.",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);

    try {
      // Replace template variables with form data
      let generatedCopy = selectedTemplate.template;
      
      // Basic replacements
      generatedCopy = generatedCopy.replace(/{productName}/g, formData.productName);
      generatedCopy = generatedCopy.replace(/{targetAudience}/g, formData.targetAudience || "valued customers");
      generatedCopy = generatedCopy.replace(/{keyBenefit}/g, formData.keyBenefit || "amazing results");
      generatedCopy = generatedCopy.replace(/{price}/g, formData.price || "special price");
      generatedCopy = generatedCopy.replace(/{discount}/g, formData.discount || "special");
      generatedCopy = generatedCopy.replace(/{urgency}/g, formData.urgency || "limited time");
      
      // Smart replacements based on context
      generatedCopy = generatedCopy.replace(/{timeLeft}/g, "24 hours");
      generatedCopy = generatedCopy.replace(/{stockLeft}/g, "few");
      generatedCopy = generatedCopy.replace(/{customerCount}/g, "1000");
      generatedCopy = generatedCopy.replace(/{rating}/g, "4.9");
      generatedCopy = generatedCopy.replace(/{reviewCount}/g, "500");
      
      // Add custom fields if provided
      if (formData.customFields) {
        generatedCopy += `\n\n${formData.customFields}`;
      }

      onCopyGenerated(generatedCopy);
      
      toast({
        title: "WhatsApp copy generated!",
        description: "Your high-converting sales copy is ready.",
      });
    } catch (error) {
      console.error("Error generating copy:", error);
      toast({
        title: "Generation failed",
        description: "Failed to generate copy. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <MessageCircle className="text-whatsapp" size={20} />
        <h2 className="text-xl font-bold text-whatsapp">WhatsApp Sales Copy Generator</h2>
        <Badge variant="secondary">{copyCategories.length * copyStyles.length}+ Templates</Badge>
      </div>

      <div className="space-y-4">
        {/* Search Templates */}
        <div className="space-y-2">
          <Label>Search Templates</Label>
          <div className="flex gap-2">
            <Input
              placeholder="Search by keyword, category, or style..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            />
            <Button variant="outline" onClick={handleSearch}>
              <Search className="h-4 w-4" />
            </Button>
            <Button variant="outline" onClick={generateRandomTemplate}>
              <Zap className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Template Selection */}
        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Category</Label>
            <Select value={formData.category} onValueChange={(value) => handleSelectChange("category", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select Category" />
              </SelectTrigger>
              <SelectContent>
                {copyCategories.map(category => (
                  <SelectItem key={category} value={category}>{category}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Style</Label>
            <Select value={formData.style} onValueChange={(value) => handleSelectChange("style", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select Style" />
              </SelectTrigger>
              <SelectContent>
                {copyStyles.map(style => (
                  <SelectItem key={style} value={style}>{style}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Template Preview */}
        {selectedTemplate && (
          <div className="p-4 bg-whatsapp-light rounded-lg border border-whatsapp/20">
            <div className="flex items-center justify-between mb-2">
              <Badge variant="outline">{selectedTemplate.category}</Badge>
              <Badge variant="secondary">{selectedTemplate.style}</Badge>
            </div>
            <p className="text-sm text-muted-foreground mb-2">{selectedTemplate.description}</p>
            <pre className="text-xs whitespace-pre-wrap bg-background p-2 rounded border">
              {selectedTemplate.template}
            </pre>
          </div>
        )}

        {/* Product Details */}
        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="productName">Product Name *</Label>
            <Input
              id="productName"
              name="productName"
              placeholder="Enter your product name"
              value={formData.productName}
              onChange={handleChange}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="targetAudience">Target Audience</Label>
            <Input
              id="targetAudience"
              name="targetAudience"
              placeholder="E.g., busy professionals, students"
              value={formData.targetAudience}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="keyBenefit">Key Benefit</Label>
            <Input
              id="keyBenefit"
              name="keyBenefit"
              placeholder="Main selling point"
              value={formData.keyBenefit}
              onChange={handleChange}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="price">Price</Label>
            <Input
              id="price"
              name="price"
              placeholder="₦5,000"
              value={formData.price}
              onChange={handleChange}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="discount">Discount %</Label>
            <Input
              id="discount"
              name="discount"
              placeholder="20"
              value={formData.discount}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="customFields">Additional Details</Label>
          <Textarea
            id="customFields"
            name="customFields"
            placeholder="Any additional information to include..."
            value={formData.customFields}
            onChange={handleChange}
            rows={3}
          />
        </div>

        <Button 
          onClick={generateCopy}
          className="w-full bg-whatsapp hover:bg-whatsapp-dark"
          disabled={isGenerating || !selectedTemplate}
        >
          {isGenerating ? "Generating..." : "Generate WhatsApp Sales Copy"}
        </Button>
      </div>
    </Card>
  );
};

export default WhatsAppCopyGenerator;