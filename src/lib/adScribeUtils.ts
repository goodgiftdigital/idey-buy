
interface AdScriptFormData {
  productName: string;
  targetAudience: string;
  adDuration: string;
  keyBenefits: string;
  toneStyle: string;
  callToAction: string;
}

export const generateAdScript = async (formData: AdScriptFormData): Promise<string> => {
  // In a real application, this would be an API call to a language model
  // For now, we'll create a template-based script generator
  
  const { productName, targetAudience, adDuration, keyBenefits, toneStyle, callToAction } = formData;
  
  // Extract benefits as array
  const benefits = keyBenefits
    ? keyBenefits.split(",").map(b => b.trim()).filter(b => b)
    : [];
  
  // Simple duration-based template selection
  const durationSeconds = parseInt(adDuration);
  
  // Calculate rough timing for sections based on duration
  const introLength = Math.max(1, Math.floor(durationSeconds / 10));
  const benefitsLength = Math.min(benefits.length, Math.floor(durationSeconds / 10));
  
  // Generate script sections
  let script = "";
  
  // Header
  script += `BTV ADVERTISEMENT - ${productName.toUpperCase()}\n`;
  script += `DURATION: ${adDuration} SECONDS\n`;
  if (targetAudience) script += `TARGET AUDIENCE: ${targetAudience}\n`;
  script += `TONE: ${toneStyle.charAt(0).toUpperCase() + toneStyle.slice(1)}\n\n`;
  
  // AUDIO/VISUAL format
  script += `[SCRIPT]\n\n`;
  
  // Intro
  script += `[SCENE 1 - OPENING]\n`;
  
  switch (toneStyle) {
    case "professional":
      script += `VISUAL: Professional setting showing ${productName} in use.\n`;
      script += `AUDIO: Confident narrator: "In today's demanding world, you need solutions that deliver results."\n\n`;
      break;
    case "friendly":
      script += `VISUAL: Warm, inviting scene with people enjoying ${productName}.\n`;
      script += `AUDIO: Friendly voice: "Hey there! Looking for something that makes life better? Meet ${productName}!"\n\n`;
      break;
    case "humorous":
      script += `VISUAL: Comedic scene of someone struggling before using ${productName}.\n`;
      script += `AUDIO: Humorous narrator: "Life before ${productName}? Let's just say it wasn't pretty..."\n\n`;
      break;
    case "dramatic":
      script += `VISUAL: Dark scene transitioning to bright reveal of ${productName}.\n`;
      script += `AUDIO: Deep voice with building music: "Everything was about to change... introducing ${productName}."\n\n`;
      break;
    case "inspirational":
      script += `VISUAL: Sunrise or achievement moment featuring ${productName}.\n`;
      script += `AUDIO: Uplifting voice: "Some moments define us. With ${productName}, every day brings new possibilities."\n\n`;
      break;
    default:
      script += `VISUAL: Clean, simple introduction of ${productName}.\n`;
      script += `AUDIO: "Introducing ${productName}. A new way forward."\n\n`;
  }
  
  // Benefits
  if (benefits.length > 0) {
    script += `[SCENE 2 - FEATURES & BENEFITS]\n`;
    
    for (let i = 0; i < Math.min(benefits.length, 3); i++) {
      script += `VISUAL: Demonstration of ${benefits[i]}.\n`;
      script += `AUDIO: "${benefits[i]}"\n`;
      
      if (i < Math.min(benefits.length, 3) - 1) {
        script += `\n`;
      }
    }
    
    script += `\n`;
  }
  
  // Call to action
  script += `[SCENE 3 - CALL TO ACTION]\n`;
  script += `VISUAL: ${productName} with BTV branding.\n`;
  
  if (callToAction) {
    script += `AUDIO: "${callToAction}"\n\n`;
  } else {
    script += `AUDIO: "Get ${productName} today!"\n\n`;
  }
  
  // End title
  script += `[END TITLE]\n`;
  script += `VISUAL: ${productName} logo with BTV watermark.\n`;
  script += `AUDIO: "${productName}. Brought to you by BTV."\n\n`;
  
  // Additional notes
  script += `[PRODUCTION NOTES]\n`;
  script += `- Total runtime: ${adDuration} seconds\n`;
  script += `- BTV standard lower-third graphics package\n`;
  script += `- Approved music selection from BTV library\n`;
  script += `- Standard legal disclaimer required at ${parseInt(adDuration) - 3} second mark\n`;
  
  return script;
};

export const getScriptTitle = (script: string): string => {
  // Extract title from the script
  const titleMatch = script.match(/BTV ADVERTISEMENT - ([^\n]+)/);
  return titleMatch ? titleMatch[1] : "Untitled Script";
};

export const formatDate = (date: Date): string => {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
};
