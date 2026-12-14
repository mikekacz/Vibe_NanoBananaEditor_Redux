import React from 'react';
import { HistoryItem } from '../types';
import { X, Clock, ArrowRight, Trash2 } from 'lucide-react';

interface HistorySidebarProps {
  isOpen: boolean;
  onClose: () => void;
  history: HistoryItem[];
  onSelect: (item: HistoryItem) => void;
  onClear: () => void;
}

export const HistorySidebar: React.FC<HistorySidebarProps> = ({ 
  isOpen, 
  onClose, 
  history, 
  onSelect,
  onClear 
}) => {
  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Sidebar Panel */}
      <div className={`
        fixed inset-y-0 right-0 z-50 w-80 bg-slate-800 border-l border-slate-700 shadow-2xl transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : 'translate-x-full'}
      `}>
        <div className="h-full flex flex-col">
          <div className="p-4 border-b border-slate-700 flex items-center justify-between bg-slate-800/50 backdrop-blur-md">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-brand-400" />
              History
            </h2>
            <div className="flex items-center gap-2">
               {history.length > 0 && (
                <button 
                  onClick={onClear}
                  className="p-2 text-slate-400 hover:text-red-400 transition-colors rounded-lg hover:bg-slate-700/50"
                  title="Clear History"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button 
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-white transition-colors rounded-lg hover:bg-slate-700/50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {history.length === 0 ? (
              <div className="text-center py-12 px-4">
                <div className="w-12 h-12 bg-slate-700/50 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Clock className="w-6 h-6 text-slate-500" />
                </div>
                <p className="text-slate-400 text-sm">No history yet. Generate an image to see it here.</p>
              </div>
            ) : (
              history.map((item) => (
                <div 
                  key={item.id}
                  onClick={() => {
                    onSelect(item);
                  }}
                  className="group bg-slate-700/30 border border-slate-700 rounded-xl overflow-hidden hover:border-brand-500/50 hover:bg-slate-700/50 transition-all cursor-pointer"
                >
                  <div className="aspect-square w-full relative overflow-hidden bg-slate-900">
                    <img 
                      src={item.imageUrl} 
                      alt={item.prompt}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                       <div className="opacity-0 group-hover:opacity-100 transform translate-y-2 group-hover:translate-y-0 transition-all duration-200 bg-black/60 backdrop-blur-sm text-white text-xs font-medium px-3 py-1.5 rounded-full flex items-center gap-1">
                         Reuse Settings <ArrowRight className="w-3 h-3" />
                       </div>
                    </div>
                  </div>
                  <div className="p-3">
                    <p className="text-xs text-slate-300 font-medium line-clamp-2 mb-2">
                      {item.prompt}
                    </p>
                    <div className="flex items-center justify-between text-[10px] text-slate-500">
                      <div className="flex gap-2">
                        <span className="bg-slate-800 px-1.5 py-0.5 rounded text-slate-400">{item.size}</span>
                        <span className="bg-slate-800 px-1.5 py-0.5 rounded text-slate-400">{item.aspectRatio}</span>
                      </div>
                      <span>{new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </>
  );
};