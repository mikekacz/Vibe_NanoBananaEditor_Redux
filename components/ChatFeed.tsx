import React, { useRef, useEffect } from 'react';
import { GenerationMessage } from '../types';
import { ChatMessage } from './ChatMessage';
import { Sparkles } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface ChatFeedProps {
  messages: GenerationMessage[];
  onRefine: (imageUrl: string) => void;
  onInpaint?: (imageUrl: string) => void;
  onUsePrompt: (prompt: string) => void;
  onRegenerate: (message: GenerationMessage) => void;
  onImageClick: (imageUrl: string) => void;
  onAddAttachment: (url: string, type: 'image' | 'pdf', name: string) => void;
  onShowErrorDetails: (title: string, details: string) => void;
}

export const ChatFeed: React.FC<ChatFeedProps> = ({ 
  messages, 
  onRefine,
  onInpaint,
  onUsePrompt, 
  onRegenerate, 
  onImageClick, 
  onAddAttachment,
  onShowErrorDetails
}) => {
  const { t } = useLanguage();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center min-h-[500px] border border-slate-800 border-dashed rounded-3xl bg-slate-900/50">
        <div className="w-20 h-20 bg-slate-800/80 rounded-2xl flex items-center justify-center mb-6 shadow-xl border border-slate-700 rotate-3">
           <Sparkles className="w-10 h-10 text-brand-400" />
        </div>
        <h3 className="text-xl font-semibold text-white mb-2">{t("feed.emptyTitle")}</h3>
        <p className="text-slate-400 max-w-sm mb-8">
          {t("feed.emptyDesc")}
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left max-w-lg w-full">
           <div className="p-3 bg-slate-800 rounded-lg border border-slate-700 text-xs text-slate-400">
             {t("feed.try1")}
           </div>
           <div className="p-3 bg-slate-800 rounded-lg border border-slate-700 text-xs text-slate-400">
             {t("feed.try2")}
           </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-4">
      {messages.map((msg) => (
        <ChatMessage 
          key={msg.id} 
          message={msg} 
          onRefine={onRefine} 
          onInpaint={onInpaint}
          onUsePrompt={onUsePrompt}
          onRegenerate={onRegenerate}
          onImageClick={onImageClick}
          onAddAttachment={onAddAttachment}
          onShowErrorDetails={onShowErrorDetails}
        />
      ))}
      <div ref={bottomRef} className="h-4" />
    </div>
  );
};