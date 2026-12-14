export type ImageSize = '1K' | '2K' | '4K';

export type StandardAspectRatio =
  | '1:1'
  | '16:9'
  | '9:16'
  | '4:3'
  | '3:4'
  | '3:2'
  | '2:3'
  | '4:5'
  | '5:4'
  | '21:9'
  | 'original';

export type ExtendedAspectRatio = '1:4' | '4:1' | '1:8' | '8:1';

export type AspectRatio = StandardAspectRatio | ExtendedAspectRatio;

export type ModelType = 'standard' | 'nano-banana-3' | 'pro';

export type ImageThinkingLevel = 'MINIMAL' | 'MEDIUM' | 'HIGH';

export interface UploadedFile {
  id: string;
  file: File;
  preview: string;
  type: 'image' | 'pdf';
  name: string;
}

export interface Attachment {
  url: string;
  type: 'image' | 'pdf';
  name: string;
}

export interface GenerationMessage {
  id: string;
  role: 'user' | 'model';
  prompt: string;
  settings: {
    size: ImageSize;
    aspectRatio: AspectRatio;
    model: ModelType;
    grounding?: boolean;
    thinkingLevel?: ImageThinkingLevel;
  };
  attachments: Attachment[];
  status: 'generating' | 'success' | 'error';
  imageUrl?: string;
  images?: string[];
  text?: string;
  error?: string;
  details?: string;
  timestamp: number;
}

export interface HistoryItem {
  id: string;
  prompt: string;
  size: ImageSize;
  aspectRatio: AspectRatio;
  imageUrl: string;
  timestamp: number;
}