import React from 'react';
import { GenerationMessage } from '../types';
import { Download, RefreshCw, Copy, AlertCircle, Sparkles, FileText, Zap, Plus, RotateCcw, Info, Brush, Globe, Check } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface ChatMessageProps {
  message: GenerationMessage;
  onRefine: (imageUrl: string) => void;
  onInpaint?: (imageUrl: string) => void;
  onUsePrompt: (prompt: string) => void;
  onRegenerate: (message: GenerationMessage) => void;
  onImageClick: (imageUrl: string) => void;
  onAddAttachment: (url: string, type: 'image' | 'pdf', name: string) => void;
  onShowErrorDetails?: (title: string, details: string) => void;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ 
  message, 
  onRefine, 
  onInpaint,
  onUsePrompt, 
  onRegenerate, 
  onImageClick, 
  onAddAttachment,
  onShowErrorDetails
}) => {
  const { t } = useLanguage();
  const [textCopied, setTextCopied] = React.useState(false);
  const isUser = message.role === 'user';

  const handleDownload = () => {
    if (message.imageUrl) {
      const link = document.createElement('a');
      link.href = message.imageUrl;
      link.download = `imagine-pro-${message.timestamp}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleCopyText = () => {
    if (message.text) {
      navigator.clipboard.writeText(message.text);
      setTextCopied(true);
      setTimeout(() => setTextCopied(false), 2000);
    }
  };

  if (isUser) {
    return (
      <div className="flex justify-end mb-6 px-4">
        <div className="max-w-[85%] lg:max-w-[65%]">
          <div className="bg-slate-700 text-slate-100 rounded-2xl rounded-tr-sm px-5 py-3.5 shadow-md">
            <p className="whitespace-pre-wrap leading-relaxed">{message.prompt}</p>
          </div>
          {message.attachments && message.attachments.length > 0 && (
            <div className="mt-2 flex gap-2 justify-end flex-wrap">
              {message.attachments.map((att, idx) => (
                <button 
                  key={idx} 
                  onClick={() => onAddAttachment(att.url, att.type, att.name)}
                  className="relative group focus:outline-none"
                  title={t("msg.reuse")}
                >
                  {att.type === 'image' ? (
                     <img 
                       src={att.url} 
                       alt={att.name}
                       className="w-10 h-10 rounded-lg border border-slate-600 object-cover shadow-sm opacity-80 group-hover:opacity-100 group-hover:ring-2 group-hover:ring-brand-500 transition-all" 
                     />
                  ) : (
                    <div className="w-10 h-10 rounded-lg border border-slate-600 bg-slate-800 flex items-center justify-center shadow-sm opacity-80 group-hover:opacity-100 group-hover:ring-2 group-hover:ring-brand-500 transition-all" title={att.name}>
                       <FileText className="w-5 h-5 text-slate-400" />
                    </div>
                  )}
                  <div className="absolute -top-1.5 -right-1.5 bg-brand-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm scale-75">
                    <Plus className="w-3 h-3" />
                  </div>
                </button>
              ))}
            </div>
          )}
          <div className="text-[10px] text-slate-500 mt-1 text-right mr-1">
             {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start mb-8 px-4 group">
      <div className="flex flex-col max-w-[95%] lg:max-w-[75%]">
        <div className="flex items-center gap-3 mb-2 px-1">
          <div className={`w-6 h-6 rounded-full flex items-center justify-center shadow-lg ${message.settings.model === 'standard' ? 'bg-orange-500' : 'bg-gradient-to-tr from-brand-500 to-purple-600'}`}>
             {message.settings.model === 'standard' ? <Zap className="w-3.5 h-3.5 text-white" /> : <Sparkles className="w-3.5 h-3.5 text-white" />}
          </div>
          <span className="text-xs font-medium text-slate-400">
            {t(`model.${message.settings.model}`)}
          </span>
          {message.settings.grounding && (
             <div className="flex items-center gap-1 bg-brand-500/10 border border-brand-500/20 px-1.5 py-0.5 rounded text-brand-400" title={message.settings.model === 'nano-banana-3' ? t("sidebar.groundingImage") : t("sidebar.grounding")}>
               <Globe className="w-3 h-3" />
             </div>
          )}
          <div className="flex gap-2 ml-2 flex-wrap">
             {(message.settings.model === 'pro' || message.settings.model === 'nano-banana-3') && (
                <span className="text-[10px] bg-slate-800 border border-slate-700 px-1.5 py-0.5 rounded text-slate-500">
                  {message.settings.size}
                </span>
             )}
             {message.settings.model === 'nano-banana-3' && message.settings.thinkingLevel && (
                <span className="text-[10px] bg-slate-800 border border-slate-700 px-1.5 py-0.5 rounded text-slate-500">
                  {t(`thinking.${message.settings.thinkingLevel}`)}
                </span>
             )}
            <span className="text-[10px] bg-slate-800 border border-slate-700 px-1.5 py-0.5 rounded text-slate-500 capitalize">
              {message.settings.aspectRatio}
            </span>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-slate-700/50 bg-slate-900 shadow-xl">
          {message.status === 'generating' && (
            <div className="aspect-square min-h-[300px] flex flex-col items-center justify-center p-8 bg-slate-800/30">
              <div className="relative">
                <div className={`absolute inset-0 blur-xl opacity-20 animate-pulse rounded-full ${message.settings.model === 'standard' ? 'bg-orange-500' : 'bg-brand-500'}`}></div>
                <div className={`relative w-12 h-12 border-2 border-t-transparent rounded-full animate-spin ${message.settings.model === 'standard' ? 'border-orange-500' : 'border-brand-500'}`}></div>
              </div>
              <p className={`mt-4 text-sm font-medium animate-pulse ${message.settings.model === 'standard' ? 'text-orange-400' : 'text-brand-400'}`}>{t("msg.creating")}</p>
            </div>
          )}

          {message.status === 'error' && (
            <div className="min-h-[200px] flex flex-col items-center justify-center p-8 bg-red-500/5 border border-red-500/10">
              <AlertCircle className="w-8 h-8 text-red-400 mb-3" />
              <p className="text-red-300 text-sm text-center max-w-xs mb-4">{message.error}</p>
              {message.details && onShowErrorDetails && (
                <button 
                  onClick={() => onShowErrorDetails(message.error || "Error", message.details || "")}
                  className="flex items-center gap-2 px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-medium rounded-lg transition-colors border border-red-500/20"
                >
                  <Info className="w-3.5 h-3.5" />
                  View Error Details
                </button>
              )}
              <div className="mt-4 flex gap-2 w-full">
                <button 
                  onClick={() => onRegenerate(message)}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-100 text-xs font-medium transition-colors border border-slate-700"
                >
                  <RotateCcw className="w-4 h-4" />
                  {t("msg.regenerate")}
                </button>
              </div>
            </div>
          )}

          {message.status === 'success' && (
            <>
              {message.imageUrl && (
                <div className="relative overflow-hidden">
                  <img 
                    src={message.imageUrl} 
                    alt="Generated" 
                    referrerPolicy="no-referrer"
                    className="w-full h-auto max-h-[600px] object-contain bg-slate-950 cursor-zoom-in active:scale-[0.99] transition-transform"
                    onClick={() => onImageClick(message.imageUrl!)}
                  />
                  <div className="absolute bottom-0 inset-x-0 p-3 bg-gradient-to-t from-black/80 via-black/40 to-transparent hidden lg:flex opacity-0 group-hover:opacity-100 transition-all duration-200 justify-between items-end backdrop-blur-[2px]">
                     <div className="flex gap-2">
                       {onInpaint && (
                         <button onClick={() => onInpaint(message.imageUrl!)} className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-lg text-white text-xs font-medium transition-colors border border-white/10" title={t("msg.mask")}>
                           <Brush className="w-3.5 h-3.5" />
                           {t("msg.mask")}
                         </button>
                       )}
                       <button onClick={() => onRefine(message.imageUrl!)} className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-lg text-white text-xs font-medium transition-colors border border-white/10" title={t("msg.refine")}><RefreshCw className="w-3.5 h-3.5" />{t("msg.refine")}</button>
                       <button onClick={() => onRegenerate(message)} className="p-1.5 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-lg text-white transition-colors border border-white/10" title={t("msg.regenerate")}><RotateCcw className="w-4 h-4" /></button>
                       <button onClick={() => onUsePrompt(message.prompt)} className="p-1.5 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-lg text-white transition-colors border border-white/10" title={t("msg.copy")}><Copy className="w-4 h-4" /></button>
                     </div>
                     <button onClick={handleDownload} className="p-1.5 bg-brand-500/80 hover:bg-brand-500 backdrop-blur-md rounded-lg text-white transition-colors shadow-lg shadow-brand-500/20" title={t("msg.download")}><Download className="w-4 h-4" /></button>
                  </div>
                </div>
              )}

              {message.images && message.images.length > 1 && (
                <div className="grid grid-cols-2 gap-2 p-2 bg-slate-950 border-t border-slate-800">
                  {message.images.slice(1).map((imgUrl, idx) => (
                    <img
                      key={idx}
                      src={imgUrl}
                      alt={`Generated ${idx + 2}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-40 object-contain bg-slate-900 rounded-lg cursor-zoom-in border border-slate-800"
                      onClick={() => onImageClick(imgUrl)}
                    />
                  ))}
                </div>
              )}

              {message.text && (
                <div className="relative group/text border-t border-slate-800 bg-slate-900/50">
                  <div className="p-4 text-sm text-slate-300 whitespace-pre-wrap leading-relaxed pr-10">
                    {message.text}
                  </div>
                  <button
                    onClick={handleCopyText}
                    className="absolute top-2 right-2 p-1.5 text-slate-500 hover:text-white bg-slate-800/50 hover:bg-slate-700 rounded-lg transition-colors opacity-0 group-hover/text:opacity-100 focus:opacity-100"
                    title="Copy text"
                  >
                    {textCopied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              )}

              {message.imageUrl && (
                <div className="lg:hidden flex flex-wrap gap-2 p-3 bg-slate-900 border-t border-slate-800">
                  {onInpaint && (
                    <button onClick={() => onInpaint(message.imageUrl!)} className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-100 text-xs font-medium transition-colors border border-slate-700"><Brush className="w-4 h-4" />{t("msg.mask")}</button>
                  )}
                  <button onClick={() => onRefine(message.imageUrl!)} className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-100 text-xs font-medium transition-colors border border-slate-700"><RefreshCw className="w-4 h-4" />{t("msg.refine")}</button>
                  <button onClick={() => onRegenerate(message)} className="flex items-center justify-center px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-100 transition-colors border border-slate-700" title={t("msg.regenerate")}><RotateCcw className="w-4 h-4" /></button>
                  <button onClick={handleDownload} className="flex items-center justify-center px-4 py-2 bg-brand-600 hover:bg-brand-500 rounded-xl text-white transition-colors shadow-lg shadow-brand-500/10 border border-brand-500/20" title={t("msg.download")}><Download className="w-4 h-4" /></button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};