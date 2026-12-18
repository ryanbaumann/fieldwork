import React, { useRef, useState } from 'react';
import { Edit3, Dices, ImageIcon, Wand2, Trash2 } from 'lucide-react';
import { processImageFile, ImageValidationError } from '../utils/image';

interface PromptInputProps {
  value: string;
  onChange: (val: string) => void;
  onImageUpload: (base64: string | null) => void;
  image: string | null;
  onSubmit?: () => void;
  isGenerating?: boolean;
  placeholder?: string;
  label?: React.ReactNode;
  enableSurpriseMe?: boolean;
  onSurpriseMe?: () => void;
  extraChipActions?: React.ReactNode;
  submitLabel?: string;
  inputClassName?: string;
  hideSubmitOnMobile?: boolean;
  disabledSubmit?: boolean;
}

export const PromptInput: React.FC<PromptInputProps> = ({
  value,
  onChange,
  onImageUpload,
  image,
  onSubmit,
  isGenerating = false,
  placeholder = 'Describe your look...',
  label,
  enableSurpriseMe = false,
  onSurpriseMe,
  extraChipActions,
  submitLabel = 'Generate',
  inputClassName = 'min-h-[84px]',
  hideSubmitOnMobile = false,
  disabledSubmit,
}) => {
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const processed = await processImageFile(file);
      onImageUpload(processed);
    } catch (err) {
      setUploadError(err instanceof ImageValidationError ? err.message : 'Could not process that image.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && onSubmit) {
      e.preventDefault();
      onSubmit();
    }
  };

  const canSubmit = disabledSubmit !== undefined ? !disabledSubmit : Boolean(value.trim() || image);

  return (
    <div className="w-full">
      <div className="flex flex-wrap justify-between items-center gap-2 mb-2">
        <label
          htmlFor="hairstyle-description"
          className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5"
        >
          {label || (
            <>
              <Edit3 size={15} className="text-primary dark:text-primary-400" aria-hidden="true" />
              <span>Describe details</span>
            </>
          )}
        </label>

        {(extraChipActions || (enableSurpriseMe && onSurpriseMe)) && (
          <div className="flex flex-wrap items-center gap-2">
            {extraChipActions}
            {enableSurpriseMe && onSurpriseMe && (
              <button
                type="button"
                onClick={onSurpriseMe}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                <Dices size={14} aria-hidden="true" />
                <span>Surprise me</span>
              </button>
            )}
          </div>
        )}
      </div>

      {uploadError && (
        <div
          className="mb-2 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg"
          role="alert"
        >
          {uploadError}
        </div>
      )}

      <div
        className={`relative rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 shadow-soft focus-within:ring-2 focus-within:ring-primary/40 focus-within:border-primary transition-colors ${
          isGenerating ? 'opacity-70 pointer-events-none' : ''
        }`}
      >
        <textarea
          id="hairstyle-description"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={`w-full px-3.5 pt-3 pb-2 bg-transparent border-none focus:outline-none text-base sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 resize-none ${inputClassName}`}
          disabled={isGenerating}
        />

        {image && (
          <div className="px-3.5 pb-3 animate-fadeIn">
            <div className="relative h-28 w-44 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700">
              <img src={image} alt="Reference hairstyle" className="w-full h-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 to-transparent px-2.5 py-1.5">
                <p className="text-white text-xs font-semibold flex items-center gap-1">
                  <ImageIcon size={12} aria-hidden="true" />
                  <span>Reference photo</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => onImageUpload(null)}
                className="absolute top-1.5 right-1.5 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-slate-900/80 text-white hover:bg-red-700 transition-colors"
                aria-label="Remove reference photo"
              >
                <Trash2 size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between px-2.5 py-2 bg-slate-50 dark:bg-slate-950/50 border-t border-slate-200 dark:border-slate-800 rounded-b-xl gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[44px] items-center gap-2 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
            disabled={isGenerating}
          >
            <ImageIcon size={15} className="text-primary dark:text-primary-400" aria-hidden="true" />
            <span>Reference photo</span>
          </button>

          {onSubmit && (
            <button
              type="button"
              onClick={onSubmit}
              disabled={!canSubmit || isGenerating}
              className={`${hideSubmitOnMobile ? 'hidden sm:inline-flex' : 'inline-flex'} min-h-[44px] items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold transition-colors ml-auto ${
                canSubmit && !isGenerating
                  ? 'bg-primary text-white hover:bg-primary-700'
                  : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400 cursor-not-allowed'
              }`}
            >
              {isGenerating ? (
                <div className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full" aria-hidden="true" />
              ) : (
                <Wand2 size={15} aria-hidden="true" />
              )}
              <span>{submitLabel}</span>
            </button>
          )}
        </div>

        <input
          ref={fileInputRef}
          id="style-reference-input"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handleFileSelect}
        />
      </div>
    </div>
  );
};
