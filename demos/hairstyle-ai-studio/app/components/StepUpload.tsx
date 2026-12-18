import React, { useState } from 'react';
import { ArrowRight, ShieldCheck, ChevronDown, ChevronUp, History } from 'lucide-react';
import { ImageUpload } from './ImageUpload';
import { UploadedImages, ViewType, GeneratedImage } from '../types';
import { loadSampleImageAsDataUrl } from '../utils/image';

interface StepUploadProps {
  images: UploadedImages;
  history?: GeneratedImage[];
  onUpload: (view: ViewType, base64: string) => void;
  onClear: (view: ViewType) => void;
  onNext: () => void;
  onJumpToResult: (result: GeneratedImage) => void;
}

const SAMPLE_PORTRAITS = [
  {
    id: 'sample-bob',
    label: 'Portrait 1',
    src: './images/optimized/women/italian-bob.jpg',
    alt: 'Sample portrait with bob hairstyle',
  },
  {
    id: 'sample-crop',
    label: 'Portrait 2',
    src: './images/optimized/men/textured-crop.jpg',
    alt: 'Sample portrait with short textured crop',
  },
  {
    id: 'sample-wolf',
    label: 'Portrait 3',
    src: './images/optimized/women/wolf-cut.jpg',
    alt: 'Sample portrait with layered wolf cut',
  },
] as const;

export const StepUpload: React.FC<StepUploadProps> = ({
  images,
  history,
  onUpload,
  onClear,
  onNext,
  onJumpToResult,
}) => {
  const [showOptionalViews, setShowOptionalViews] = useState(false);
  const [loadingSampleId, setLoadingSampleId] = useState<string | null>(null);
  const [activeSampleId, setActiveSampleId] = useState<string | null>(null);
  const [sampleError, setSampleError] = useState<string | null>(null);

  const handleSelectSample = async (sample: (typeof SAMPLE_PORTRAITS)[number]) => {
    setSampleError(null);
    setLoadingSampleId(sample.id);
    try {
      const dataUrl = await loadSampleImageAsDataUrl(sample.src);
      onUpload('front', dataUrl);
      setActiveSampleId(sample.id);
    } catch {
      setSampleError('Could not load that sample portrait. Try uploading your own photo.');
    } finally {
      setLoadingSampleId(null);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <header className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Try a hairstyle
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
          Upload a front photo or pick a sample.
        </p>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900 space-y-5">
        <ImageUpload
          view="front"
          image={images.front}
          onUpload={(view, base64) => {
            if (view === 'front') setActiveSampleId(null);
            onUpload(view, base64);
          }}
          onClear={(view) => {
            if (view === 'front') setActiveSampleId(null);
            onClear(view);
          }}
          required
        />

        {/* One-tap sample portraits */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            Or try a sample portrait
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            {SAMPLE_PORTRAITS.map((sample) => {
              const isSelected = activeSampleId === sample.id && !!images.front;
              const isLoading = loadingSampleId === sample.id;
              return (
                <button
                  key={sample.id}
                  type="button"
                  disabled={loadingSampleId !== null}
                  onClick={() => handleSelectSample(sample)}
                  aria-pressed={isSelected}
                  className={`min-h-[44px] flex flex-col sm:flex-row items-center gap-1.5 sm:gap-2 rounded-xl border p-2 sm:p-1.5 text-center sm:text-left transition-colors disabled:opacity-60 ${
                    isSelected
                      ? 'border-primary bg-primary-50 text-primary-800 dark:border-primary-400 dark:bg-primary-950/50 dark:text-primary-200'
                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200 dark:hover:border-slate-700'
                  }`}
                >
                  <img
                    src={sample.src}
                    alt={sample.alt}
                    width={48}
                    height={48}
                    className="h-12 w-12 sm:h-10 sm:w-10 shrink-0 rounded-lg object-cover bg-slate-200 dark:bg-slate-800"
                  />
                  <span className="text-xs font-semibold leading-tight">
                    {isLoading ? 'Loading…' : sample.label}
                  </span>
                </button>
              );
            })}
          </div>
          {sampleError && (
            <p className="text-xs font-medium text-red-700 dark:text-red-300" role="alert">
              {sampleError}
            </p>
          )}
        </div>

        {/* Collapsible optional views for Side & Back */}
        <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
          <button
            type="button"
            aria-expanded={showOptionalViews}
            onClick={() => setShowOptionalViews(!showOptionalViews)}
            className="min-h-[44px] w-full flex items-center justify-between py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-primary dark:hover:text-primary-400 transition-colors"
          >
            <span>Add side &amp; back angles (optional)</span>
            {showOptionalViews ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
          </button>

          {showOptionalViews && (
            <div className="grid grid-cols-2 gap-3 pt-3 pb-1 animate-fadeIn">
              <ImageUpload
                view="side"
                image={images.side}
                onUpload={onUpload}
                onClear={onClear}
              />
              <ImageUpload
                view="back"
                image={images.back}
                onUpload={onUpload}
                onClear={onClear}
              />
            </div>
          )}
        </div>

        {/* Desktop action footer */}
        <div className="hidden sm:flex items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-600 dark:text-slate-300 max-w-sm leading-snug flex items-start gap-2">
            <ShieldCheck size={15} className="shrink-0 mt-0.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
            <span>Sent to Google Gemini to generate looks and never stored on our servers. History stays in this browser.</span>
          </p>
          <button
            type="button"
            disabled={!images.front}
            onClick={onNext}
            className={`min-h-[44px] px-6 py-2.5 rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
              images.front
                ? 'bg-primary text-white hover:bg-primary-700 cursor-pointer'
                : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400 cursor-not-allowed'
            }`}
          >
            <span>Choose style</span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Saved History shortcut */}
      {history && history.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 flex items-center justify-between gap-3 text-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-slate-700 dark:text-slate-200">
            {history.length} saved {history.length === 1 ? 'look' : 'looks'} in this browser.
          </span>
          <button
            type="button"
            onClick={() => onJumpToResult(history[0])}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-primary hover:bg-primary-50 dark:text-primary-400 dark:hover:bg-primary-950/50"
          >
            <History size={15} aria-hidden="true" />
            <span>History</span>
          </button>
        </div>
      )}

      {/* Sticky Bottom CTA on Mobile */}
      <div className="safe-area-bottom fixed bottom-0 inset-x-0 z-40 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 sm:hidden">
        <div className="px-4 pt-3 flex flex-col gap-1.5">
          <button
            type="button"
            disabled={!images.front}
            onClick={onNext}
            className={`min-h-[44px] w-full flex items-center justify-between px-4 py-2.5 rounded-xl font-semibold text-sm transition-colors ${
              images.front
                ? 'bg-primary text-white hover:bg-primary-700'
                : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400 cursor-not-allowed'
            }`}
          >
            <span>Choose style</span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
          <p className="text-[11px] text-slate-600 dark:text-slate-300 text-center flex items-center justify-center gap-1">
            <ShieldCheck size={12} className="text-emerald-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span>Not stored on our servers · history stays on-device</span>
          </p>
        </div>
      </div>
    </div>
  );
};
