import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { X, ChevronRight } from "lucide-react";

interface Step {
  emoji: string;
  title: string;
  desc: string;
}

interface OnboardingGuideProps {
  storageKey: string;
  title: string;
  steps: Step[];
}

const OnboardingGuide = ({ storageKey, title, steps }: OnboardingGuideProps) => {
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(storageKey) === "1");

  if (dismissed) return null;

  const dismiss = () => {
    localStorage.setItem(storageKey, "1");
    setDismissed(true);
  };

  return (
    <Card className="m-4 p-4 bg-gradient-to-br from-primary/10 to-accent/10 border-primary/30 animate-fade-in">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-sm">{title}</h3>
        <button onClick={dismiss} className="text-muted-foreground hover:text-foreground">
          <X size={14} />
        </button>
      </div>
      <div className="space-y-2">
        {steps.map((s, i) => (
          <div key={i} className="flex items-start gap-2 text-xs">
            <span className="font-bold text-primary w-5 shrink-0">{i + 1}.</span>
            <span className="shrink-0">{s.emoji}</span>
            <div>
              <p className="font-semibold">{s.title}</p>
              <p className="text-muted-foreground text-[10px]">{s.desc}</p>
            </div>
          </div>
        ))}
      </div>
      <Button variant="ghost" size="sm" className="w-full mt-3 text-xs" onClick={dismiss}>
        Got it <ChevronRight size={12} className="ml-0.5" />
      </Button>
    </Card>
  );
};

export default OnboardingGuide;
