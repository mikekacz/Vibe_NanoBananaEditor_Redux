import React, { useEffect } from 'react';
import { X, Download, Brush } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface ImageModalProps {
  imageUrl: string | null;
  onClose: () => void;
  onInpaint?: () => void;
}

export const ImageModal: React.FC<ImageModalProps> = ({ imageUrl, onClose, onInpaint }) => {
  const { t } = useLanguage();

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  if (!imageUrl) return null;

  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = `imagine-pro-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div 
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-md p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <button
        onClick={onClose}
        className="absolute top-4 right-4 p-2 text-white/70 hover:text-white bg-white/10 rounded-full hover:bg-white/20 transition-colors z-50"
      >
        <X className="w-6 h-6" />
      </button>

      <div className="relative w-full h-full flex items-center justify-center pointer-events-none">
        <img
          src={imageUrl}
          alt="Full size"
          className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl pointer-events-auto cursor-default"
          onClick={(e) => e.stopPropagation()}
        />
        
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 pointer-events-auto flex gap-4">
             {onInpaint && (
               <button
                 onClick={(e) => {
                   e.stopPropagation();
                   onInpaint();
                 }}
                 className="flex items-center gap-2 px-5 py-2.5 bg-slate-700/80 hover:bg-slate-600 text-white rounded-full font-medium backdrop-blur-md shadow-lg transition-transform hover:scale-105 active:scale-95 border border-white/10"
               >
                 <Brush className="w-4 h-4" />
                 {t("msg.mask")}
               </button>
             )}
             <button
              onClick={handleDownload}
              className="flex items-center gap-2 px-5 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-full font-medium shadow-lg shadow-brand-500/20 transition-transform hover:scale-105 active:scale-95"
            >
              <Download className="w-4 h-4" />
              {t("modal.download")}
            </button>
        </div>
      </div>
    </div>
  );
};