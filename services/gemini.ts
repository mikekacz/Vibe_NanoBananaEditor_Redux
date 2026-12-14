import { ImageSize, AspectRatio, ModelType, ImageThinkingLevel } from "../types";

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      const base64Data = result.split(',')[1];
      resolve(base64Data);
    };
    reader.onerror = (error) => reject(error);
  });
};

export const dataUrlToFile = async (dataUrl: string, filename: string): Promise<File> => {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return new File([blob], filename, { type: blob.type });
};

export class GeminiGenerationError extends Error {
  details: string;
  constructor(message: string, details: string) {
    super(message);
    this.name = 'GeminiGenerationError';
    this.details = details;
  }
}

export const generateImage = async (
  prompt: string,
  size: ImageSize,
  aspectRatio: AspectRatio,
  referenceFiles: File[] = [],
  modelType: ModelType = 'standard',
  maskFile: File | null = null,
  grounding: boolean = false,
  thinkingLevel: ImageThinkingLevel = 'MEDIUM'
): Promise<{ imageUrl?: string; images?: string[]; text?: string }> => {
  try {
    const encodedReferenceFiles = await Promise.all(
      referenceFiles.map(async (file) => ({
        mimeType: file.type || 'image/png',
        data: await fileToBase64(file),
      }))
    );

    const encodedMaskFile = maskFile
      ? {
          mimeType: maskFile.type || 'image/png',
          data: await fileToBase64(maskFile),
        }
      : null;

    const response = await fetch('/api/gemini/generate-image', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt,
        size,
        aspectRatio,
        modelType,
        grounding,
        thinkingLevel: modelType === 'nano-banana-3' ? thinkingLevel : undefined,
        referenceFiles: encodedReferenceFiles,
        maskFile: encodedMaskFile,
      }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const message = data.error || `Request failed with status ${response.status}`;
      const details =
        data.details ||
        JSON.stringify(
          {
            status: response.status,
            error: message,
            modelType,
            timestamp: new Date().toISOString(),
          },
          null,
          2
        );
      throw new GeminiGenerationError(message, details);
    }

    return {
      imageUrl: data.imageUrl,
      images: data.images,
      text: data.text,
    };
  } catch (error: unknown) {
    if (error instanceof GeminiGenerationError) {
      throw error;
    }

    const err = error as { message?: string; stack?: string };
    const details = JSON.stringify(
      {
        message: err.message,
        stack: err.stack,
        modelType,
        timestamp: new Date().toISOString(),
      },
      null,
      2
    );

    throw new GeminiGenerationError(err.message || 'Unknown API Error', details);
  }
};