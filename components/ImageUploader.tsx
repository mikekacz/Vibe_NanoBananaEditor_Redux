import React, { useRef } from 'react';
import { Upload, X, ImagePlus } from 'lucide-react';
import { UploadedFile } from '../types';

interface ImageUploaderProps {
  images: UploadedFile[];
  onImagesChange: (images: UploadedFile[]) => void;
  disabled: boolean;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({ images, onImagesChange, disabled }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processFiles(Array.from(e.target.files));
    }
  };

  const processFiles = (files: File[]) => {
    const newImages: UploadedFile[] = files
      .filter(file => file.type.startsWith('image/'))
      .map(file => ({
        id: Math.random().toString(36).substring(7),
        file,
        preview: URL.createObjectURL(file),
        type: 'image',
        name: file.name
      }));
    
    onImagesChange([...images, ...newImages]);
  };

  const removeImage = (id: string) => {
    onImagesChange(images.filter(img => img.id !== id));
  };

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-slate-300 block">
        Reference Images (Optional)
      </label>
      
      <div className="grid grid-cols-4 gap-2">
        {images.map((img) => (
          <div key={img.id} className="relative aspect-square group">
            <img 
              src={img.preview} 
              alt="Reference" 
              className="w-full h-full object-cover rounded-lg border border-slate-600"
            />
            <button
              onClick={() => removeImage(img.id)}
              disabled={disabled}
              className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 shadow-md"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ))}
        
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled}
          className={`
            aspect-square rounded-lg border-2 border-dashed border-slate-700 bg-slate-800/50 
            flex flex-col items-center justify-center gap-1 hover:border-brand-500/50 hover:bg-slate-800 transition-all
            ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
          `}
        >
          <ImagePlus className="w-6 h-6 text-slate-400" />
          <span className="text-[10px] text-slate-500 font-medium">Add Image</span>
        </button>
      </div>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelect}
        accept="image/*"
        multiple
        className="hidden"
      />
    </div>
  );
};