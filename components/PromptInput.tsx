import React from 'react';

interface PromptInputProps {
  value: string;
  onChange: (value: string) => void;
  onEnter: () => void;
  disabled: boolean;
}

export const PromptInput: React.FC<PromptInputProps> = ({ value, onChange, onEnter, disabled }) => {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onEnter();
    }
  };

  return (
    <div className="space-y-2">
      <label htmlFor="prompt" className="text-sm font-medium text-slate-300 block">
        Image Prompt
      </label>
      <div className="relative group">
        <textarea
          id="prompt"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder="A futuristic city with flying cars, neon lights, cyberpunk style..."
          className={`
            w-full h-32 bg-slate-900 border border-slate-700 rounded-xl p-4 text-slate-100 placeholder-slate-500
            focus:ring-2 focus:ring-brand-500 focus:border-brand-500 focus:outline-none resize-none transition-all duration-200
            disabled:opacity-50 disabled:cursor-not-allowed
            shadow-inner
          `}
        />
        <div className="absolute bottom-3 right-3 text-xs text-slate-500 bg-slate-900/80 px-2 py-1 rounded pointer-events-none">
           Press Enter to generate
        </div>
      </div>
    </div>
  );
};