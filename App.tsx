import React, { useState, useEffect, useRef } from 'react';
import { generateImage, dataUrlToFile, GeminiGenerationError } from './services/gemini';
import { saveFile, getFile, clearDB } from './services/db';
import { ImageSize, AspectRatio, ExtendedAspectRatio, UploadedFile, GenerationMessage, Attachment, ModelType, ImageThinkingLevel } from './types';
import { ChatFeed } from './components/ChatFeed';
import { ImageModal } from './components/ImageModal';
import { ErrorModal } from './components/ErrorModal';
import { InpaintingModal } from './components/InpaintingModal';
import { Settings, Image as ImageIcon, AlertCircle, Ratio, X, SendHorizontal, Menu, ChevronLeft, Receipt, FileText, Paperclip, Cpu, Sliders, ChevronDown, ChevronRight, Layers, Trash2, Brush, Globe, Brain } from 'lucide-react';
import { LanguageProvider, useLanguage } from './contexts/LanguageContext';
import { PricingProvider, usePricing } from './contexts/PricingContext';

const STORAGE_KEY_MESSAGES = 'imagine_pro_messages_v1';
const STORAGE_KEY_COST = 'imagine_pro_cost_v1';

const PRIMARY_ASPECT_RATIOS: AspectRatio[] = ['1:1', '16:9', '9:16', '4:3', '3:4', 'original'];
const EXTRA_ASPECT_RATIOS: AspectRatio[] = ['3:2', '2:3', '4:5', '5:4', '21:9'];
const NANO3_EXTENDED_RATIOS: ExtendedAspectRatio[] = ['1:4', '4:1', '1:8', '8:1'];

const ImagineProApp: React.FC = () => {
  const { t, language, setLanguage } = useLanguage();
  const { getCost, exchangeRatePln } = usePricing();
  const [prompt, setPrompt] = useState('');
  const [size, setSize] = useState<ImageSize>('1K');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
  const [showMoreRatios, setShowMoreRatios] = useState(false);
  const [model, setModel] = useState<ModelType>('standard');
  const [thinkingLevel, setThinkingLevel] = useState<ImageThinkingLevel>('MEDIUM');
  const [variations, setVariations] = useState<number>(1);
  const [grounding, setGrounding] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [initializing, setInitializing] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [detailedError, setDetailedError] = useState<{ title: string; details: string } | null>(null);
  const [inpaintImage, setInpaintImage] = useState<string | null>(null);
  
  const [sessionCost, setSessionCost] = useState(0);
  const [messages, setMessages] = useState<GenerationMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      const savedCost = localStorage.getItem(STORAGE_KEY_COST);
      if (savedCost) setSessionCost(parseFloat(savedCost));

      const savedMessages = localStorage.getItem(STORAGE_KEY_MESSAGES);
      if (savedMessages) {
        try {
          const parsed: any[] = JSON.parse(savedMessages);
          const hydrated: GenerationMessage[] = await Promise.all(parsed.map(async (rawMsg) => {
            const normalizedModel: ModelType =
              rawMsg.settings?.model === 'nano-banana-2'
                ? 'nano-banana-3'
                : (rawMsg.settings?.model || 'standard');
            const normalizedSize: ImageSize =
              rawMsg.settings?.size === '2K' || rawMsg.settings?.size === '4K'
                ? rawMsg.settings.size
                : '1K';
            const msg: GenerationMessage = {
              ...rawMsg,
              settings: {
                ...rawMsg.settings,
                model: normalizedModel,
                size: normalizedSize,
              },
            };

            if (msg.role === 'model' && msg.status === 'success') {
              const data = await getFile(msg.id);
              const extraImages: string[] = [];
              if (Array.isArray(rawMsg.images) && rawMsg.images.length > 1) {
                for (let idx = 1; idx < rawMsg.images.length; idx++) {
                  const extra = await getFile(`${msg.id}-img-${idx}`);
                  if (extra) extraImages.push(extra);
                }
              }
              const allImages = data ? [data, ...extraImages] : undefined;
              return { ...msg, imageUrl: data || undefined, images: allImages };
            }
            if (msg.attachments && msg.attachments.length > 0) {
              const hydratedAttachments = await Promise.all(msg.attachments.map(async (att, idx) => {
                const data = await getFile(`${msg.id}-att-${idx}`);
                return { ...att, url: data || att.url };
              }));
              return { ...msg, attachments: hydratedAttachments };
            }
            return msg;
          }));
          setMessages(hydrated);
        } catch (e) {
          console.error("Failed to parse history", e);
        }
      }

      if (window.innerWidth < 1024) setSidebarOpen(false);
      setInitializing(false);
    };
    init();
  }, []);

  useEffect(() => {
    if (model !== 'nano-banana-3' && NANO3_EXTENDED_RATIOS.includes(aspectRatio as ExtendedAspectRatio)) {
      setAspectRatio('1:1');
    }
  }, [model, aspectRatio]);

  useEffect(() => {
    if (initializing) return;
    const metadataOnly = messages.map(m => {
      const { imageUrl, images, ...rest } = m;
      const cleanAttachments = m.attachments?.map(att => ({ ...att, url: att.url.startsWith('data:') ? 'idb_ref' : att.url }));
      const cleanImages = images && images.length > 1 ? images.map(() => 'idb_ref') : undefined;
      return { ...rest, images: cleanImages, attachments: cleanAttachments };
    });
    localStorage.setItem(STORAGE_KEY_MESSAGES, JSON.stringify(metadataOnly));
    localStorage.setItem(STORAGE_KEY_COST, sessionCost.toString());
  }, [messages, sessionCost, initializing]);

  const handleClearHistory = async () => {
    if (!confirmClear) {
      setConfirmClear(true);
      setTimeout(() => setConfirmClear(false), 3000);
      return;
    }
    setConfirmClear(false);
    setMessages([]);
    setSessionCost(0);
    localStorage.removeItem(STORAGE_KEY_MESSAGES);
    localStorage.removeItem(STORAGE_KEY_COST);
    await clearDB();
  };

  const saveGeneratedImages = async (msgId: string, imageUrl?: string, images?: string[]) => {
    if (imageUrl) {
      await saveFile(msgId, imageUrl);
    }
    if (images && images.length > 1) {
      for (let idx = 1; idx < images.length; idx++) {
        await saveFile(`${msgId}-img-${idx}`, images[idx]);
      }
    }
  };

  const handleGenerate = async () => {
    if ((!prompt.trim() && uploadedFiles.length === 0) || loading) return;
    
    setLoading(true);
    setGlobalError(null);
    const currentPrompt = prompt;
    const currentFiles = [...uploadedFiles];

    const currentSettings = {
      size,
      aspectRatio,
      model,
      grounding: model === 'standard' ? false : grounding,
      thinkingLevel: model === 'nano-banana-3' ? thinkingLevel : undefined,
    };
    const currentVariations = variations;
    
    setPrompt('');
    setUploadedFiles([]);

    const timestamp = Date.now();
    const userMessageId = `user-${timestamp}`;
    
    const attachments: Attachment[] = await Promise.all(currentFiles.map(async (f, idx) => {
      const attId = `${userMessageId}-att-${idx}`;
      await saveFile(attId, f.preview);
      return { url: f.preview, type: f.type, name: f.name };
    }));

    const userMessage: GenerationMessage = {
      id: userMessageId,
      role: 'user',
      prompt: currentPrompt || (currentFiles.length > 0 ? "Variation / Context" : ""),
      settings: { ...currentSettings },
      attachments: attachments,
      status: 'success',
      timestamp: timestamp
    };

    const modelMessages: GenerationMessage[] = Array.from({ length: currentVariations }).map((_, i) => ({
      id: `model-${timestamp}-${i}`,
      role: 'model',
      prompt: currentPrompt,
      settings: { ...currentSettings },
      attachments: attachments,
      status: 'generating',
      timestamp: timestamp + 1 + i
    }));

    setMessages(prev => [...prev, userMessage, ...modelMessages]);

    const generationPromises = modelMessages.map(async (msg) => {
      try {
        const referenceRawFiles = currentFiles.map(f => f.file);
        const { imageUrl, images, text } = await generateImage(
          currentPrompt,
          currentSettings.size,
          currentSettings.aspectRatio,
          referenceRawFiles,
          currentSettings.model,
          null,
          currentSettings.grounding,
          currentSettings.thinkingLevel
        );
        await saveGeneratedImages(msg.id, imageUrl, images);
        setMessages(prev => prev.map(m => m.id === msg.id ? { ...m, status: 'success', imageUrl, images, text } : m));
        const cost = getCost(currentSettings.model, currentSettings.size);
        setSessionCost(prev => prev + cost);
      } catch (err: any) {
        const errorMessage = err.message || t("errorGeneric");
        const errorDetails = err instanceof GeminiGenerationError ? err.details : JSON.stringify(err, null, 2);
        
        setMessages(prev => prev.map(m => 
          m.id === msg.id 
            ? { ...m, status: 'error', error: errorMessage, details: errorDetails }
            : m
        ));
      }
    });

    await Promise.allSettled(generationPromises);
    setLoading(false);
  };

  const handleInpaintSubmit = async (maskBlob: Blob, editPrompt: string) => {
    if (!inpaintImage || loading) return;
    
    setLoading(true);
    setGlobalError(null);

    const timestamp = Date.now();
    const userMessageId = `user-edit-${timestamp}`;
    const modelMessageId = `model-edit-${timestamp}`;
    const modelToUse: ModelType = model === 'standard' ? 'nano-banana-3' : model;
    const currentSettings = {
      size,
      aspectRatio,
      model: modelToUse,
      grounding,
      thinkingLevel: modelToUse === 'nano-banana-3' ? thinkingLevel : undefined,
    };

    const userMessage: GenerationMessage = {
      id: userMessageId,
      role: 'user',
      prompt: `Edit Mask: ${editPrompt}`,
      settings: { ...currentSettings },
      attachments: [{ url: inpaintImage, type: 'image', name: 'original.png' }],
      status: 'success',
      timestamp: timestamp
    };

    const modelMessage: GenerationMessage = {
      id: modelMessageId,
      role: 'model',
      prompt: editPrompt,
      settings: { ...currentSettings },
      attachments: [],
      status: 'generating',
      timestamp: timestamp + 1
    };

    setMessages(prev => [...prev, userMessage, modelMessage]);

    try {
      const originalFile = await dataUrlToFile(inpaintImage, 'original.png');
      const maskFile = new File([maskBlob], 'mask.png', { type: 'image/png' });

      const { imageUrl, images, text } = await generateImage(
        editPrompt,
        size,
        aspectRatio,
        [originalFile],
        modelToUse,
        maskFile,
        grounding,
        currentSettings.thinkingLevel
      );
      
      await saveGeneratedImages(modelMessageId, imageUrl, images);
      setMessages(prev => prev.map(m => m.id === modelMessageId ? { ...m, status: 'success', imageUrl, images, text } : m));
      
      const cost = getCost(modelToUse, size);
      setSessionCost(prev => prev + cost);
    } catch (err: any) {
      const errorMessage = err.message || t("errorGeneric");
      const errorDetails = err instanceof GeminiGenerationError ? err.details : JSON.stringify(err, null, 2);
      
      setMessages(prev => prev.map(m => 
        m.id === modelMessageId 
          ? { ...m, status: 'error', error: errorMessage, details: errorDetails }
          : m
      ));
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerate = async (message: GenerationMessage) => {
    if (loading) return;
    setLoading(true);
    setGlobalError(null);
    const timestamp = Date.now();
    const modelMessage: GenerationMessage = {
      id: `model-regen-${timestamp}`,
      role: 'model',
      prompt: message.prompt,
      settings: { ...message.settings },
      attachments: [...message.attachments],
      status: 'generating',
      timestamp: timestamp
    };
    setMessages(prev => [...prev, modelMessage]);
    try {
      const referenceRawFiles = await Promise.all(message.attachments.map(async (att) => await dataUrlToFile(att.url, att.name)));
      const { imageUrl, images, text } = await generateImage(
        message.prompt,
        message.settings.size,
        message.settings.aspectRatio,
        referenceRawFiles,
        message.settings.model,
        null,
        message.settings.grounding,
        message.settings.thinkingLevel
      );
      await saveGeneratedImages(modelMessage.id, imageUrl, images);
      setMessages(prev => prev.map(m => m.id === modelMessage.id ? { ...m, status: 'success', imageUrl, images, text } : m));
      const cost = getCost(message.settings.model, message.settings.size);
      setSessionCost(prev => prev + cost);
    } catch (err: any) {
      const errorMessage = err.message || t("errorGeneric");
      const errorDetails = err instanceof GeminiGenerationError ? err.details : JSON.stringify(err, null, 2);
      setMessages(prev => prev.map(m => m.id === modelMessage.id ? { ...m, status: 'error', error: errorMessage, details: errorDetails } : m));
    } finally {
      setLoading(false);
    }
  };

  const handleRefine = async (imageUrl: string) => {
    try {
      const file = await dataUrlToFile(imageUrl, `refine.png`);
      const newFile: UploadedFile = {
        id: Math.random().toString(36).substring(7),
        file: file,
        preview: imageUrl,
        type: 'image',
        name: 'refine.png'
      };
      setUploadedFiles(prev => [...prev, newFile]);
      document.getElementById('chat-prompt-input')?.focus();
    } catch (e) {
      setGlobalError(t("error.refine"));
    }
  };

  const handleAddAttachment = async (url: string, type: 'image' | 'pdf', name: string) => {
    try {
      const file = await dataUrlToFile(url, name);
      const newFile: UploadedFile = { id: Math.random().toString(36).substring(7), file: file, preview: URL.createObjectURL(file), type: type, name: name };
      setUploadedFiles(prev => [...prev, newFile]);
      document.getElementById('chat-prompt-input')?.focus();
    } catch (e) {
      setGlobalError(t("error.refine"));
    }
  };

  const handleUsePrompt = (text: string) => {
    setPrompt(text);
    document.getElementById('chat-prompt-input')?.focus();
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles: UploadedFile[] = Array.from<File>(e.target.files).map((file) => ({ id: Math.random().toString(36).substring(7), file, preview: URL.createObjectURL(file), type: file.type === 'application/pdf' ? 'pdf' : 'image', name: file.name }));
      setUploadedFiles(prev => [...prev, ...newFiles]);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    const newFiles: UploadedFile[] = [];
    
    // Iterate through DataTransferItemList
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.indexOf('image') !== -1) {
        const file = item.getAsFile();
        if (file) {
           const validFile = file as File;
           newFiles.push({
            id: Math.random().toString(36).substring(7),
            file: validFile,
            preview: URL.createObjectURL(validFile),
            type: 'image',
            name: `pasted-image-${Date.now()}.png`
          });
        }
      }
    }

    if (newFiles.length > 0) {
      e.preventDefault();
      setUploadedFiles(prev => [...prev, ...newFiles]);
    }
  };

  const removeUploadedFile = (id: string) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== id));
  };

  if (initializing) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-950 text-slate-100">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-500"></div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden">
      <ImageModal 
        imageUrl={previewImage} 
        onClose={() => setPreviewImage(null)} 
        onInpaint={() => {
          if (previewImage) {
            setInpaintImage(previewImage);
            setPreviewImage(null);
          }
        }}
      />
      <ErrorModal error={detailedError} onClose={() => setDetailedError(null)} />
      <InpaintingModal imageUrl={inpaintImage} onClose={() => setInpaintImage(null)} onGenerate={handleInpaintSubmit} />
      
      <div className={`fixed inset-y-0 left-0 z-30 w-72 bg-slate-900 border-r border-slate-800 transform transition-transform duration-300 ease-in-out flex flex-col ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:relative lg:translate-x-0`}>
        <div className="h-16 flex items-center justify-between px-6 border-b border-slate-800">
           <div className="flex items-center">
             <div className="bg-gradient-to-tr from-brand-500 to-purple-500 p-1.5 rounded-lg mr-3">
               <ImageIcon className="w-4 h-4 text-white" />
             </div>
             <span className="font-bold text-lg tracking-tight text-white">{t("app.title")}</span>
           </div>
           <button onClick={() => setSidebarOpen(false)} className="lg:hidden ml-auto text-slate-400 hover:text-white">
             <ChevronLeft className="w-5 h-5" />
           </button>
        </div>
        <div className="p-6 space-y-8 flex-1 overflow-y-auto">
          <div>
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Settings className="w-3.5 h-3.5" /> {t("sidebar.settings")}
            </h3>
            <div className="space-y-6">
              <div className="space-y-3">
                <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
                  <Ratio className="w-4 h-4 text-slate-400" /> {t("sidebar.aspectRatio")}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {PRIMARY_ASPECT_RATIOS.map((r) => (
                    <button key={r} onClick={() => setAspectRatio(r)} className={`py-2 px-1 rounded-lg text-xs font-medium transition-all capitalize ${aspectRatio === r ? 'bg-brand-600 text-white shadow-sm ring-1 ring-brand-500' : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200'}`}>
                      {r}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setShowMoreRatios(!showMoreRatios)}
                  className="text-xs text-slate-400 hover:text-brand-400 transition-colors flex items-center gap-1"
                >
                  {showMoreRatios ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                  {showMoreRatios ? t("sidebar.lessRatios") : t("sidebar.moreRatios")}
                </button>
                {showMoreRatios && (
                  <div className="space-y-3 pt-1">
                    <div className="grid grid-cols-3 gap-2">
                      {EXTRA_ASPECT_RATIOS.map((r) => (
                        <button key={r} onClick={() => setAspectRatio(r)} className={`py-2 px-1 rounded-lg text-xs font-medium transition-all ${aspectRatio === r ? 'bg-brand-600 text-white shadow-sm ring-1 ring-brand-500' : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200'}`}>
                          {r}
                        </button>
                      ))}
                    </div>
                    {model === 'nano-banana-3' && (
                      <div className="space-y-2">
                        <p className="text-[11px] text-slate-500 font-medium">{t("sidebar.ultraRatios")}</p>
                        <div className="grid grid-cols-4 gap-1.5">
                          {NANO3_EXTENDED_RATIOS.map((r) => (
                            <button key={r} onClick={() => setAspectRatio(r)} className={`py-1.5 px-1 rounded-lg text-xs font-medium transition-all ${aspectRatio === r ? 'bg-brand-600 text-white shadow-sm ring-1 ring-brand-500' : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200'}`}>
                              {r}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="border-t border-slate-800 pt-4">
                <button onClick={() => setAdvancedOpen(!advancedOpen)} className="flex items-center justify-between w-full text-left text-sm font-medium text-slate-300 hover:text-white transition-colors group focus:outline-none">
                  <span className="flex items-center gap-2"><Sliders className="w-4 h-4 text-slate-400 group-hover:text-brand-400 transition-colors" />{t("sidebar.advanced")}</span>
                  {advancedOpen ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronRight className="w-4 h-4 text-slate-500" />}
                </button>
                {advancedOpen && (
                  <div className="space-y-6 mt-5 animate-in slide-in-from-top-2 duration-200">
                    <div className="space-y-3">
                      <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
                        <Cpu className="w-4 h-4 text-slate-400" /> {t("sidebar.model")}
                      </label>
                      <div className="flex flex-col gap-2">
                        {(['standard', 'nano-banana-3', 'pro'] as ModelType[]).map(m => (
                          <button key={m} onClick={() => setModel(m)} className={`flex items-center justify-between p-3 rounded-lg border transition-all text-left ${model === m ? 'bg-brand-500/10 border-brand-500/50 ring-1 ring-brand-500/20' : 'bg-slate-800 border-slate-700 hover:bg-slate-700'}`}>
                            <span className={`text-sm font-medium ${model === m ? 'text-brand-400' : 'text-slate-300'}`}>{t(`model.${m}`)}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    {(model === 'pro' || model === 'nano-banana-3') && (
                      <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
                        <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
                          <Globe className="w-4 h-4 text-slate-400" /> {model === 'nano-banana-3' ? t("sidebar.groundingImage") : t("sidebar.grounding")}
                        </label>
                        <button 
                          onClick={() => setGrounding(!grounding)}
                          className={`w-full flex items-center justify-between p-3 rounded-lg border transition-all ${grounding ? 'bg-brand-500/10 border-brand-500/50 ring-1 ring-brand-500/20' : 'bg-slate-800 border-slate-700 hover:bg-slate-700'}`}
                        >
                          <span className={`text-sm font-medium ${grounding ? 'text-brand-400' : 'text-slate-300'}`}>{grounding ? 'Enabled' : 'Disabled'}</span>
                          <div className={`w-10 h-5 rounded-full relative transition-colors ${grounding ? 'bg-brand-500' : 'bg-slate-600'}`}>
                            <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-transform ${grounding ? 'left-6' : 'left-1'}`} />
                          </div>
                        </button>
                      </div>
                    )}
                    {(model === 'pro' || model === 'nano-banana-3') && (
                      <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
                        <label className="text-sm font-medium text-slate-300">{t("sidebar.resolution")}</label>
                        <div className="grid grid-cols-3 gap-2">
                          {(['1K', '2K', '4K'] as ImageSize[]).map((s) => (
                            <button key={s} onClick={() => setSize(s)} className={`py-2 px-1 rounded-lg text-xs font-medium transition-all ${size === s ? 'bg-brand-600 text-white shadow-sm ring-1 ring-brand-500' : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200'}`}>
                              {s}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {model === 'nano-banana-3' && (
                      <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
                        <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
                          <Brain className="w-4 h-4 text-slate-400" /> {t("sidebar.thinkingLevel")}
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {(['MINIMAL', 'MEDIUM', 'HIGH'] as ImageThinkingLevel[]).map((level) => (
                            <button
                              key={level}
                              onClick={() => setThinkingLevel(level)}
                              className={`py-2 px-1 rounded-lg text-xs font-medium transition-all ${thinkingLevel === level ? 'bg-brand-600 text-white shadow-sm ring-1 ring-brand-500' : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200'}`}
                            >
                              {t(`thinking.${level}`)}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
                      <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
                        <Layers className="w-4 h-4 text-slate-400" /> {t("sidebar.variations")}
                      </label>
                      <div className="flex p-1 bg-slate-800 rounded-lg">
                        {[1, 2, 4].map((v) => (
                          <button key={v} onClick={() => setVariations(v)} className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-all ${variations === v ? 'bg-slate-700 text-white shadow ring-1 ring-slate-600' : 'text-slate-400 hover:text-white'}`}>
                            {v}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="pt-6 border-t border-slate-800">
             <div className="bg-slate-800/50 rounded-xl p-4 text-xs text-slate-400 leading-relaxed border border-slate-800">
               <p className="mb-2 font-medium text-slate-300">{t("sidebar.tipsTitle")}</p>
               <ul className="space-y-2 list-disc pl-4">
                 <li>{t("sidebar.tip1")}</li>
                 <li>{t("sidebar.tip2")}</li>
                 <li>{t("sidebar.tip3")}</li>
               </ul>
             </div>
          </div>
        </div>
        <div className="p-4 border-t border-slate-800 bg-slate-900 space-y-4">
           <div className="space-y-2 px-2">
             <div className="flex items-center justify-between text-sm">
               <div className="flex items-center gap-2 text-slate-400"><Receipt className="w-4 h-4" /><span>{t("sidebar.cost")}</span></div>
               <span className="font-mono font-medium text-brand-400">{language === 'pl' ? `${(sessionCost * exchangeRatePln).toFixed(2)} PLN` : `$${sessionCost.toFixed(3)}`}</span>
             </div>
             <button onClick={handleClearHistory} className={`w-full flex items-center justify-center gap-2 py-2 text-xs transition-colors ${confirmClear ? 'text-red-400 font-medium' : 'text-slate-500 hover:text-red-400'}`}>
               <Trash2 className="w-3.5 h-3.5" />{confirmClear ? t("sidebar.clearConfirm") : t("sidebar.clear")}
             </button>
           </div>
           <div className="flex items-center justify-between bg-slate-800 rounded-lg p-1">
             {(['en', 'pl'] as const).map(l => (
               <button key={l} onClick={() => setLanguage(l)} className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-md text-xs font-medium transition-colors ${language === l ? 'bg-slate-700 text-white shadow' : 'text-slate-400 hover:text-white'}`}>{l.toUpperCase()}</button>
             ))}
           </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col min-w-0 bg-slate-950 relative">
        <div className="lg:hidden h-14 border-b border-slate-800 flex items-center px-4 bg-slate-900/50 backdrop-blur-md sticky top-0 z-10">
          <button onClick={() => setSidebarOpen(true)} className="p-2 -ml-2 text-slate-400 hover:text-white">
            <Menu className="w-6 h-6" />
          </button>
          <span className="font-semibold text-white ml-2">{t("app.title")}</span>
        </div>
        <div className="flex-1 overflow-y-auto scroll-smooth">
          <div className="max-w-3xl mx-auto w-full pt-6">
             <ChatFeed 
               messages={messages} 
               onRefine={handleRefine} 
               onInpaint={setInpaintImage}
               onUsePrompt={handleUsePrompt} 
               onRegenerate={handleRegenerate} 
               onImageClick={setPreviewImage} 
               onAddAttachment={handleAddAttachment}
               onShowErrorDetails={(title, details) => setDetailedError({ title, details })}
             />
          </div>
        </div>
        <div className="p-4 bg-slate-950 border-t border-slate-800 z-20">
          <div className="max-w-3xl mx-auto w-full space-y-3">
             {globalError && (
               <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 flex items-center gap-2 text-sm text-red-300 animate-in fade-in slide-in-from-bottom-2">
                 <AlertCircle className="w-4 h-4 shrink-0" />{globalError}
               </div>
             )}
             {uploadedFiles.length > 0 && (
               <div className="flex gap-3 overflow-x-auto py-2">
                 {uploadedFiles.map((file) => (
                   <div key={file.id} className="relative group shrink-0">
                     {file.type === 'image' ? (
                       <>
                         <img 
                           src={file.preview} 
                           alt="Upload" 
                           className="h-16 w-16 rounded-lg object-cover border border-slate-700 shadow-md cursor-pointer hover:ring-2 hover:ring-brand-500/50 transition-all" 
                           onClick={() => setPreviewImage(file.preview)}
                         />
                         <button 
                           onClick={(e) => {
                              e.stopPropagation();
                              setInpaintImage(file.preview);
                           }}
                           className="absolute -bottom-1.5 -right-1.5 bg-slate-800 text-slate-300 hover:text-white hover:bg-brand-600 rounded-full p-1 border border-slate-600 shadow-sm opacity-0 group-hover:opacity-100 transition-all z-10 scale-75"
                           title={t("msg.mask")}
                         >
                           <Brush className="w-3 h-3" />
                         </button>
                       </>
                     ) : (
                       <div className="h-16 w-16 rounded-lg border border-slate-700 shadow-md bg-slate-800 flex flex-col items-center justify-center text-slate-400 p-1">
                         <FileText className="w-6 h-6 mb-1" />
                         <span className="text-[8px] leading-tight text-center w-full truncate px-0.5">{file.name}</span>
                       </div>
                     )}
                     <button onClick={() => removeUploadedFile(file.id)} className="absolute -top-1.5 -right-1.5 bg-slate-800 text-slate-300 hover:text-white rounded-full p-0.5 border border-slate-600 shadow-sm z-20">
                       <X className="w-3 h-3" />
                     </button>
                   </div>
                 ))}
               </div>
             )}
            <div className="relative bg-slate-900 border border-slate-700 rounded-2xl shadow-lg focus-within:ring-2 focus-within:ring-brand-500/50 focus-within:border-brand-500 transition-all">
              <textarea 
                id="chat-prompt-input" 
                value={prompt} 
                onChange={(e) => setPrompt(e.target.value)} 
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleGenerate(); } }} 
                onPaste={handlePaste}
                disabled={loading} 
                placeholder={uploadedFiles.length > 0 ? t("input.placeholderRefine") : t("input.placeholder")} 
                className="w-full bg-transparent border-none text-slate-100 placeholder-slate-500 px-4 py-3.5 pr-28 min-h-[60px] max-h-[200px] resize-none focus:ring-0 rounded-2xl" 
                rows={1} 
                onInput={(e) => { 
                  const target = e.target as HTMLTextAreaElement; 
                  target.style.height = 'auto'; 
                  target.style.height = `${Math.min(target.scrollHeight, 200)}px`; 
                }} 
              />
              <div className="absolute bottom-2 right-2 flex items-center gap-2">
                <input type="file" ref={fileInputRef} onChange={handleFileSelect} accept="image/*,.pdf" multiple className="hidden" />
                <button onClick={() => fileInputRef.current?.click()} disabled={loading} className="p-2 text-slate-400 hover:text-brand-400 hover:bg-slate-800 rounded-lg transition-colors" title={t("btn.addRef")}>
                  <Paperclip className="w-5 h-5" />
                </button>
                <div className="relative group flex items-center">
                  <div className="absolute bottom-full right-0 mb-2 px-2 py-1 bg-slate-800 text-xs text-slate-300 rounded border border-slate-700 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap shadow-xl z-10">
                    {t("tooltip.cost")}: {language === 'pl' ? `${(getCost(model, size) * variations * exchangeRatePln).toFixed(2)} PLN` : `$${(getCost(model, size) * variations).toFixed(3)}`}
                  </div>
                  <button onClick={handleGenerate} disabled={loading || (!prompt.trim() && uploadedFiles.length === 0)} className={`p-2 rounded-lg transition-all ${loading || (!prompt.trim() && uploadedFiles.length === 0) ? 'bg-slate-800 text-slate-600 cursor-not-allowed' : 'bg-brand-600 text-white hover:bg-brand-500 shadow-lg shadow-brand-500/20'}`} title={t("btn.generate")}>
                    {loading ? <div className="animate-spin h-5 w-5 border-2 border-white/20 border-t-white rounded-full" /> : <SendHorizontal className="w-5 h-5" />}
                  </button>
                </div>
              </div>
            </div>
            <div className="text-center">
              <p className="text-[10px] text-slate-600">{t("input.disclaimer")}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <LanguageProvider>
      <PricingProvider>
        <ImagineProApp />
      </PricingProvider>
    </LanguageProvider>
  );
};

export default App;