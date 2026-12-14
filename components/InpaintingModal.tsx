import React, { useRef, useState, useEffect } from 'react';
import { X, Undo2, Trash2, Eraser, Brush, SendHorizontal } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface InpaintingModalProps {
  imageUrl: string | null;
  onClose: () => void;
  onGenerate: (mask: Blob, prompt: string) => Promise<void>;
}

interface Point {
  x: number;
  y: number;
}

interface Stroke {
  points: Point[];
  size: number;
}

export const InpaintingModal: React.FC<InpaintingModalProps> = ({ imageUrl, onClose, onGenerate }) => {
  const { t } = useLanguage();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [brushSize, setBrushSize] = useState(30);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [currentStroke, setCurrentStroke] = useState<Stroke | null>(null);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (imageUrl) {
      const img = new Image();
      img.src = imageUrl;
      img.onload = () => {
        setImageSize({ width: img.naturalWidth, height: img.naturalHeight });
      };
    }
  }, [imageUrl]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose, loading]);

  useEffect(() => {
    if (canvasRef.current && containerRef.current && imageSize.width > 0) {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      
      // Calculate aspect ratio fit
      const containerAspect = container.clientWidth / container.clientHeight;
      const imageAspect = imageSize.width / imageSize.height;
      
      let finalWidth, finalHeight;
      if (containerAspect > imageAspect) {
        finalHeight = container.clientHeight;
        finalWidth = finalHeight * imageAspect;
      } else {
        finalWidth = container.clientWidth;
        finalHeight = finalWidth / imageAspect;
      }

      // Set display size
      canvas.style.width = `${finalWidth}px`;
      canvas.style.height = `${finalHeight}px`;
      
      // Set actual resolution to match image for high quality masking
      canvas.width = imageSize.width;
      canvas.height = imageSize.height;
      
      redraw();
    }
  }, [imageSize, strokes, currentStroke]);

  const getCanvasPoint = (e: React.MouseEvent | React.TouchEvent): Point | null => {
    if (!canvasRef.current) return null;
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    
    // Scale coordinates from screen space to canvas space (image resolution)
    const scaleX = canvasRef.current.width / rect.width;
    const scaleY = canvasRef.current.height / rect.height;

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  };

  const handleStart = (e: React.MouseEvent | React.TouchEvent) => {
    if (loading) return;
    const point = getCanvasPoint(e);
    if (point) {
      setIsDrawing(true);
      setCurrentStroke({ points: [point], size: brushSize * (imageSize.width / 1000) }); // Scale brush relative to image
    }
  };

  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !currentStroke || loading) return;
    const point = getCanvasPoint(e);
    if (point) {
      setCurrentStroke(prev => prev ? { ...prev, points: [...prev.points, point] } : null);
    }
  };

  const handleEnd = () => {
    if (!isDrawing || !currentStroke) return;
    setIsDrawing(false);
    setStrokes(prev => [...prev, currentStroke]);
    setCurrentStroke(null);
  };

  const redraw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw all completed strokes
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(239, 68, 68, 0.5)'; // Red tint for mask
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.5)'; // Red tint for mask

    const drawStroke = (stroke: Stroke) => {
      if (stroke.points.length < 1) return;
      ctx.lineWidth = stroke.size;
      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
      }
      ctx.stroke();
      
      // Draw circles at start/end for smooth dots
      ctx.beginPath();
      ctx.arc(stroke.points[0].x, stroke.points[0].y, stroke.size / 2, 0, Math.PI * 2);
      ctx.fill();
      if (stroke.points.length > 1) {
        ctx.beginPath();
        ctx.arc(stroke.points[stroke.points.length - 1].x, stroke.points[stroke.points.length - 1].y, stroke.size / 2, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    strokes.forEach(drawStroke);
    if (currentStroke) drawStroke(currentStroke);
  };

  const handleGenerate = async () => {
    if (!prompt.trim() || strokes.length === 0 || loading || !imageUrl) return;
    setLoading(true);

    try {
      // 1. Create the binary mask (Black background, White drawing)
      const maskCanvas = document.createElement('canvas');
      maskCanvas.width = imageSize.width;
      maskCanvas.height = imageSize.height;
      const ctx = maskCanvas.getContext('2d');
      if (!ctx) throw new Error("Could not create mask context");

      // Fill black (keep area)
      ctx.fillStyle = 'black';
      ctx.fillRect(0, 0, maskCanvas.width, maskCanvas.height);

      // Draw white (mask area)
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'white';
      ctx.fillStyle = 'white';

      const drawStroke = (stroke: Stroke) => {
        if (stroke.points.length < 1) return;
        ctx.lineWidth = stroke.size;
        ctx.beginPath();
        ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
        for (let i = 1; i < stroke.points.length; i++) {
          ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
        }
        ctx.stroke();
        
        ctx.beginPath();
        ctx.arc(stroke.points[0].x, stroke.points[0].y, stroke.size / 2, 0, Math.PI * 2);
        ctx.fill();
        if (stroke.points.length > 1) {
           ctx.beginPath();
           ctx.arc(stroke.points[stroke.points.length - 1].x, stroke.points[stroke.points.length - 1].y, stroke.size / 2, 0, Math.PI * 2);
           ctx.fill();
        }
      };

      strokes.forEach(drawStroke);

      // 2. Convert to Blob
      const blob = await new Promise<Blob | null>(resolve => maskCanvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error("Failed to create mask blob");

      await onGenerate(blob, prompt);
      onClose();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleUndo = () => {
    setStrokes(prev => prev.slice(0, -1));
  };

  const handleClear = () => {
    setStrokes([]);
  };

  if (!imageUrl) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950 flex flex-col animate-in fade-in duration-200">
      {/* Header */}
      <div className="h-16 border-b border-slate-800 flex items-center justify-between px-6 bg-slate-900">
        <h2 className="text-white font-semibold flex items-center gap-2">
           <Brush className="w-5 h-5 text-brand-400" />
           {t("inpaint.title")}
        </h2>
        <button onClick={onClose} disabled={loading} className="p-2 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors">
          <X className="w-6 h-6" />
        </button>
      </div>

      {/* Editor Area */}
      <div className="flex-1 relative bg-slate-950 overflow-hidden flex flex-col md:flex-row">
        
        {/* Toolbar */}
        <div className="w-full md:w-64 bg-slate-900 border-b md:border-b-0 md:border-r border-slate-800 p-4 flex flex-col gap-6 z-10">
           <div className="space-y-3">
             <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">{t("inpaint.brushSize")}</label>
             <div className="flex items-center gap-3">
               <div className="w-2 h-2 rounded-full bg-slate-500"></div>
               <input 
                 type="range" 
                 min="10" 
                 max="100" 
                 value={brushSize} 
                 onChange={(e) => setBrushSize(parseInt(e.target.value))}
                 className="flex-1 accent-brand-500 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer"
               />
               <div className="w-6 h-6 rounded-full bg-slate-500"></div>
             </div>
           </div>

           <div className="flex gap-2">
             <button onClick={handleUndo} disabled={strokes.length === 0} className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-colors border border-slate-700">
               <Undo2 className="w-4 h-4" /> {t("inpaint.undo")}
             </button>
             <button onClick={handleClear} disabled={strokes.length === 0} className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-colors border border-slate-700">
               <Trash2 className="w-4 h-4" /> {t("inpaint.clear")}
             </button>
           </div>
           
           <div className="p-3 bg-slate-800/50 rounded-lg border border-slate-800 text-xs text-slate-400 leading-relaxed">
             {t("inpaint.tip")}
           </div>
        </div>

        {/* Canvas Area */}
        <div className="flex-1 relative flex items-center justify-center bg-[url('https://esm.sh/lucide-react/icons/grid.svg')] bg-repeat opacity-100" ref={containerRef}>
          {/* Checkerboard background for transparency (simulated dark) */}
          <div className="absolute inset-0 opacity-5 pointer-events-none" 
               style={{ backgroundImage: 'radial-gradient(#475569 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
          </div>
          
          <div className="relative shadow-2xl">
            <img 
              src={imageUrl} 
              alt="Background" 
              className="block pointer-events-none select-none max-w-full max-h-full"
              style={{ width: canvasRef.current?.style.width, height: canvasRef.current?.style.height }}
            />
            <canvas
              ref={canvasRef}
              className="absolute inset-0 cursor-crosshair touch-none"
              onMouseDown={handleStart}
              onMouseMove={handleMove}
              onMouseUp={handleEnd}
              onMouseLeave={handleEnd}
              onTouchStart={handleStart}
              onTouchMove={handleMove}
              onTouchEnd={handleEnd}
            />
          </div>
        </div>

        {/* Bottom Prompt Bar */}
        <div className="absolute bottom-0 inset-x-0 p-4 bg-slate-900/90 backdrop-blur-md border-t border-slate-800 z-20">
           <div className="max-w-3xl mx-auto flex gap-3">
             <input 
               type="text" 
               value={prompt}
               onChange={(e) => setPrompt(e.target.value)}
               placeholder={t("inpaint.promptPlaceholder")}
               className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
               onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
             />
             <button 
               onClick={handleGenerate}
               disabled={loading || !prompt.trim() || strokes.length === 0}
               className={`px-6 rounded-xl font-medium flex items-center gap-2 transition-all ${loading || !prompt.trim() || strokes.length === 0 ? 'bg-slate-800 text-slate-500 cursor-not-allowed' : 'bg-brand-600 hover:bg-brand-500 text-white shadow-lg shadow-brand-500/20'}`}
             >
               {loading ? <div className="animate-spin w-5 h-5 border-2 border-white/20 border-t-white rounded-full"></div> : <SendHorizontal className="w-5 h-5" />}
               <span className="hidden sm:inline">{t("inpaint.generate")}</span>
             </button>
           </div>
        </div>
      </div>
    </div>
  );
};