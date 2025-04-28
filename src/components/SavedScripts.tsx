
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Share, Trash, Film } from "lucide-react";
import { toast } from "@/components/ui/use-toast";

interface SavedScriptsProps {
  scripts: { id: string; content: string; date: string; title: string }[];
  onDeleteScript: (id: string) => void;
}

const SavedScripts = ({ scripts, onDeleteScript }: SavedScriptsProps) => {
  const [expandedScript, setExpandedScript] = useState<string | null>(null);

  const copyToClipboard = (content: string) => {
    navigator.clipboard.writeText(content);
    toast({
      title: "Copied to clipboard",
      description: "Ad script copied to clipboard successfully!",
    });
  };

  const handleDelete = (id: string) => {
    onDeleteScript(id);
    toast({
      title: "Script deleted",
      description: "Your ad script has been removed from your library.",
    });
  };

  if (scripts.length === 0) {
    return (
      <Card className="p-6 mt-6">
        <div className="flex flex-col items-center py-8 text-center">
          <Film className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="font-medium text-lg">No saved scripts yet</h3>
          <p className="text-muted-foreground mt-1">
            Generated scripts will appear here once you save them.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6 mt-6">
      <h2 className="text-xl font-bold mb-4 text-btv-vivid-purple">Saved Scripts</h2>
      <Accordion type="single" collapsible className="w-full">
        {scripts.map((script) => (
          <AccordionItem key={script.id} value={script.id}>
            <AccordionTrigger className="hover:text-btv-purple">
              <div className="flex flex-col items-start text-left">
                <span className="font-medium">{script.title || "Untitled Script"}</span>
                <span className="text-xs text-muted-foreground">{script.date}</span>
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="bg-secondary p-4 rounded-md mt-2 mb-4 border border-border">
                <pre className="ad-script-text text-xs">{script.content}</pre>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => copyToClipboard(script.content)}
                >
                  <Share className="mr-2 h-4 w-4" />
                  Copy
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleDelete(script.id)}
                >
                  <Trash className="mr-2 h-4 w-4" />
                  Delete
                </Button>
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </Card>
  );
};

export default SavedScripts;
