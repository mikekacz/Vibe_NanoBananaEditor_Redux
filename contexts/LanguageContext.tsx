import React, { createContext, useContext, useState, ReactNode } from 'react';

export type Language = 'en' | 'pl';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const translations: Record<Language, Record<string, string>> = {
  en: {
    "app.title": "ImaginePro",
    "sidebar.settings": "Generation Settings",
    "sidebar.model": "Model",
    "sidebar.aspectRatio": "Aspect Ratio",
    "sidebar.moreRatios": "More ratios",
    "sidebar.lessRatios": "Fewer ratios",
    "sidebar.ultraRatios": "Nano Banana 3 Wide / Tall",
    "sidebar.resolution": "Resolution",
    "sidebar.thinkingLevel": "Thinking Level",
    "thinking.MINIMAL": "Minimal",
    "thinking.MEDIUM": "Medium",
    "thinking.HIGH": "High",
    "sidebar.variations": "Variations",
    "sidebar.advanced": "Advanced Settings",
    "sidebar.grounding": "Google Search Grounding",
    "sidebar.groundingImage": "Web & Image Search",
    "sidebar.tipsTitle": "Tips:",
    "sidebar.tip1": "Describe style (e.g., \"cinematic\", \"oil painting\").",
    "sidebar.tip2": "Specify lighting (e.g., \"neon\", \"golden hour\").",
    "sidebar.tip3": "Use Nano Banana 3 for 4K, cutouts, or image search.",
    "sidebar.cost": "Session Cost (Est.)",
    "sidebar.clear": "Clear History",
    "sidebar.clearConfirm": "Click again to confirm",
    "tooltip.cost": "Est. Cost",
    "model.standard": "$ Nano Banana Lite (Flash Lite)",
    "model.nano-banana-3": "$$ Nano Banana 3",
    "model.nano-banana-2": "$$ Nano Banana 3",
    "model.pro": "$$$ Nano Banana Pro",
    "input.placeholder": "Imagine something...",
    "input.placeholderRefine": "Describe how to change the image...",
    "input.disclaimer": "Gemini models can make mistakes. AI generated images.",
    "feed.emptyTitle": "Start Creating",
    "feed.emptyDesc": "Enter a prompt below to generate your first image. Your creation history will appear here.",
    "feed.try1": "Try: \"A cyberpunk street food vendor in Tokyo, neon lights, 8k\"",
    "feed.try2": "Try: \"Oil painting of a cozy cottage in autumn woods\"",
    "msg.gemini": "Gemini",
    "msg.creating": "Creating masterpiece...",
    "msg.refine": "Refine / Edit",
    "msg.mask": "Mask / Inpaint",
    "msg.copy": "Copy Prompt",
    "msg.regenerate": "Regenerate",
    "msg.download": "Download",
    "msg.reuse": "Reuse Image",
    "modal.download": "Download Image",
    "error.refine": "Could not load image for refinement.",
    "btn.generate": "Generate",
    "btn.generating": "Generating...",
    "btn.addRef": "Add Reference (Image/PDF)",
    "errorGeneric": "Failed to generate image",
    "inpaint.title": "Edit with Mask",
    "inpaint.brushSize": "Brush Size",
    "inpaint.clear": "Clear Mask",
    "inpaint.undo": "Undo",
    "inpaint.promptPlaceholder": "Describe what to put in the masked area...",
    "inpaint.generate": "Generate Edit",
    "inpaint.cancel": "Cancel",
    "inpaint.tip": "Paint over the area you want to modify.",
    "error.verboseTitle": "Generation Error",
    "error.verboseDesc": "The model was unable to complete this request. See technical details below."
  },
  pl: {
    "app.title": "ImaginePro",
    "sidebar.settings": "Ustawienia generowania",
    "sidebar.model": "Model",
    "sidebar.aspectRatio": "Proporcje",
    "sidebar.moreRatios": "Więcej proporcji",
    "sidebar.lessRatios": "Mniej proporcji",
    "sidebar.ultraRatios": "Nano Banana 3 Szerokie / Wysokie",
    "sidebar.resolution": "Rozdzielczość",
    "sidebar.thinkingLevel": "Poziom myślenia",
    "thinking.MINIMAL": "Minimalny",
    "thinking.MEDIUM": "Średni",
    "thinking.HIGH": "Wysoki",
    "sidebar.variations": "Warianty",
    "sidebar.advanced": "Zaawansowane",
    "sidebar.grounding": "Uziemienie (Google Search)",
    "sidebar.groundingImage": "Wyszukiwarka i Obrazy Google",
    "sidebar.tipsTitle": "Wskazówki:",
    "sidebar.tip1": "Opisz styl (np. „filmowy”, „obraz olejny”).",
    "sidebar.tip2": "Określ oświetlenie (np. „neon”, „złota godzina”).",
    "sidebar.tip3": "Użyj Nano Banana 3 dla 4K, wycinek lub wyszukiwania obrazów.",
    "sidebar.cost": "Koszt sesji (Szac.)",
    "sidebar.clear": "Wyczyść historię",
    "sidebar.clearConfirm": "Kliknij ponownie, aby potwierdzić",
    "tooltip.cost": "Szac. koszt",
    "model.standard": "$ Nano Banana Lite (Flash Lite)",
    "model.nano-banana-3": "$$ Nano Banana 3",
    "model.nano-banana-2": "$$ Nano Banana 3",
    "model.pro": "$$$ Nano Banana Pro",
    "input.placeholder": "Wymyśl coś...",
    "input.placeholderRefine": "Opisz, jak zmienić obraz...",
    "input.disclaimer": "Modele Gemini mogą popełniać błędy. Obrazy generowane przez AI.",
    "feed.emptyTitle": "Zacznij tworzyć",
    "feed.emptyDesc": "Wpisz polecenie, aby wygenerować pierwszy obraz. Twoja historia pojawi się tutaj.",
    "feed.try1": "Spróbuj: „Cyberpunkowy sprzedawca w Tokio, neony, 8k”",
    "feed.try2": "Spróbuj: „Obraz olejny przytulnej chatki w lesie”",
    "msg.gemini": "Gemini",
    "msg.creating": "Tworzenie arcydzieła...",
    "msg.refine": "Ulepsz / Edytuj",
    "msg.mask": "Maskuj / Zmień",
    "msg.copy": "Kopiuj opis",
    "msg.regenerate": "Generuj ponownie",
    "msg.download": "Pobierz",
    "msg.reuse": "Użyj ponownie",
    "modal.download": "Pobierz obraz",
    "error.refine": "Nie można załadować obrazu do edycji.",
    "btn.generate": "Generuj",
    "btn.generating": "Generowanie...",
    "btn.addRef": "Dodaj plik odniesienia (Obraz/PDF)",
    "errorGeneric": "Nie udało się wygenerować obrazu",
    "inpaint.title": "Edycja z Maską",
    "inpaint.brushSize": "Rozmiar Pędzla",
    "inpaint.clear": "Wyczyść",
    "inpaint.undo": "Cofnij",
    "inpaint.promptPlaceholder": "Opisz co wstawić w zamaskowanym obszarze...",
    "inpaint.generate": "Generuj Zmianę",
    "inpaint.cancel": "Anuluj",
    "inpaint.tip": "Zamaluj obszar, który chcesz zmodyfikować.",
    "error.verboseTitle": "Błąd generowania",
    "error.verboseDesc": "Model nie mógł zrealizować tego żądania. Zobacz szczegóły techniczne poniżej."
  }
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>('en');

  const t = (key: string) => {
    return translations[language][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used within a LanguageProvider');
  return context;
};