import React, { useEffect } from 'react';
import { X, AlertCircle, Terminal, Copy, Check } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface ErrorModalProps {
  error: { title: string; details: string } | null;
  onClose: () => void;
}

export const ErrorModal: React.FC<ErrorModalProps> = ({ error, onClose }) => {
  const { t } = useLanguage();
  const [copied, setCopied] = React.useState(false);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  if (!error) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(error.details);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div 
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="relative w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-800/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-500/10 rounded-lg">
              <AlertCircle className="w-5 h-5 text-red-400" />
            </div>
            <h3 className="font-semibold text-slate-100">{t("error.verboseTitle") || "Error Details"}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="space-y-2">
            <p className="text-sm font-medium text-red-400">{error.title}</p>
            <p className="text-xs text-slate-500">{t("error.verboseDesc") || "The model was unable to complete this request. See technical details below."}</p>
          </div>

          <div className="relative group">
            <div className="absolute top-3 right-3 flex items-center gap-2">
              <button 
                onClick={handleCopy}
                className="p-1.5 bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white rounded border border-slate-700 transition-all"
                title="Copy log"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
            <div className="bg-black/40 rounded-xl border border-slate-800 p-4 font-mono text-xs text-slate-300 overflow-auto max-h-[300px] leading-relaxed whitespace-pre-wrap">
              <div className="flex items-center gap-2 text-slate-500 mb-3 border-b border-slate-800 pb-2">
                <Terminal className="w-3.5 h-3.5" />
                <span>TECHNICAL_LOG</span>
              </div>
              {error.details}
            </div>
          </div>
          
          <div className="bg-slate-800/30 rounded-lg p-3 text-[11px] text-slate-400 italic">
            Note: "IMAGE_OTHER" often indicates safety filters (sensitive content) or high server load. Try refining the prompt to be more specific and less ambiguous.
          </div>
        </div>

        <div className="p-4 border-t border-slate-800 bg-slate-900/50 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium rounded-xl transition-colors border border-slate-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};