import React, { useState, useMemo, useEffect } from 'react';
import { RotateCcw, Download, History, Scissors, Share2, Trash2, X } from 'lucide-react';
import { GeneratedImage } from '../types';
import { PromptInput } from './PromptInput';
import { MarkdownText } from './MarkdownText';
import { LoadingSpinner } from './LoadingSpinner';
import { HistoryItem } from './HistoryItem';
import { RefinementTools, REFINEMENT_TOOLS } from './RefinementTools';

const mimeFromDataUrl = (url: string) => /^data:([^;,]+)[;,]/i.exec(url)?.[1]?.toLowerCase() || '';

const extensionFromMime = (mime: string) => {
  const normalizedMime = mime.toLowerCase().split(';', 1)[0];
  if (normalizedMime === 'image/jpeg' || normalizedMime === 'image/jpg') return 'jpg';
  if (normalizedMime === 'image/webp') return 'webp';
  return 'png';
};

interface StepResultProps {
  result: GeneratedImage;
  originalImage?: string | null;
  history: GeneratedImage[];
  onHistorySelect: (item: GeneratedImage) => void;
  onRestart: () => void;
  onRefine: (text: string, refImage: string | null) => Promise<void>;
  isRefining: boolean;
  refinementPrompt?: string;
  onCancelRefinement?: () => void;
  onCtaClick: (type: 'book' | 'pro') => void;
  onDeleteHistoryItem: (id: string, e: React.MouseEvent) => void;
  onClearHistory: () => void;
}

export const StepResult: React.FC<StepResultProps> = ({
  result,
  originalImage,
  history,
  onHistorySelect,
  onRestart,
  onRefine,
  isRefining,
  refinementPrompt,
  onCancelRefinement,
  onCtaClick,
  onDeleteHistoryItem,
  onClearHistory,
}) => {
  const [refinementText, setRefinementText] = useState('');
  const [refImage, setRefImage] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [compareView, setCompareView] = useState<'generated' | 'original'>('generated');

  useEffect(() => {
    setCompareView('generated');
  }, [result.id]);

  const handleDownload = async () => {
    let mime = mimeFromDataUrl(result.url);
    if (!mime && result.url.startsWith('blob:')) {
      try {
        mime = (await (await fetch(result.url)).blob()).type;
      } catch {
        // Keep fallback extension if MIME lookup fails.
      }
    }
    const link = document.createElement('a');
    link.href = result.url;
    link.download = `hairstyle-${result.id}.${extensionFromMime(mime)}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleShare = async () => {
    try {
      const res = await fetch(result.url);
      const blob = await res.blob();
      const mime = blob.type || mimeFromDataUrl(result.url) || 'image/png';
      const file = new File([blob], `hairstyle-${result.id}.${extensionFromMime(mime)}`, { type: mime });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: result.title || 'My new hairstyle',
          text: 'Check out this look from Hairstyle Studio',
        });
        return;
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return;
    }
    await handleDownload();
  };

  const handleClearHistoryClick = () => {
    if (confirmClear) {
      onClearHistory();
      setConfirmClear(false);
    } else {
      setConfirmClear(true);
      window.setTimeout(() => setConfirmClear(false), 3000);
    }
  };

  const submitRefinement = () => {
    if ((!refinementText.trim() && !refImage) || isRefining) return;
    onRefine(refinementText, refImage);
    setRefinementText('');
    setRefImage(null);
  };

  const toggleRefinement = (option: string) => {
    setRefinementText((prev) => {
      const lowerPrev = prev.toLowerCase();
      const lowerOption = option.toLowerCase();

      if (lowerPrev.includes(lowerOption)) {
        const escapedOption = option.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`(^|,\\s*)${escapedOption}(,\\s*|$)`, 'i');
        const newVal = prev
          .replace(regex, (_match, p1, p2) => (p1 && p2 ? ', ' : ''))
          .trim();
        return newVal.replace(/^,\s*/, '').replace(/,\s*$/, '').replace(/,\s*,/g, ',');
      }
      return prev ? `${prev}, ${option}` : option;
    });
  };

  const selectedRefinements = useMemo(() => {
    const lowerText = refinementText.toLowerCase();
    const allOptions = REFINEMENT_TOOLS.flatMap((tool) => tool.options);
    return allOptions.filter((opt) => lowerText.includes(opt.toLowerCase()));
  }, [refinementText]);

  const displayedImage = compareView === 'original' && originalImage ? originalImage : result.url;
  const displayedAlt = compareView === 'original' && originalImage ? 'Original portrait' : 'Generated hairstyle';

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Your look
          </h1>
          <div className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
            <MarkdownText text={result.title || 'Generated style'} />
          </div>
        </div>

        {/* Desktop Actions */}
        <div className="hidden sm:flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRestart}
            className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 text-sm font-semibold transition-colors"
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>New photo</span>
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 text-sm font-semibold transition-colors"
          >
            <Share2 size={15} aria-hidden="true" />
            <span>Share</span>
          </button>
          <button
            type="button"
            onClick={() => onCtaClick('book')}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200 text-sm font-semibold transition-colors"
          >
            <Scissors size={15} aria-hidden="true" />
            <span>Brief</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white hover:bg-primary-700 text-sm font-semibold transition-colors"
          >
            <Download size={15} aria-hidden="true" />
            <span>Save</span>
          </button>
        </div>
      </div>

      {/* Inline non-blocking refinement progress banner */}
      {isRefining && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary-200 bg-primary-50 px-4 py-3 dark:border-primary-800 dark:bg-primary-950/50 animate-fadeIn"
        >
          <div className="flex items-center gap-3 min-w-0">
            <LoadingSpinner size="sm" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Refining…
              </p>
              {refinementPrompt && (
                <p className="text-xs text-slate-700 dark:text-slate-200 truncate">
                  {refinementPrompt}
                </p>
              )}
            </div>
          </div>
          {onCancelRefinement && (
            <button
              type="button"
              onClick={onCancelRefinement}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:border-red-300 hover:text-red-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-red-700 dark:hover:text-red-300"
            >
              <X size={14} aria-hidden="true" />
              <span>Cancel</span>
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sidebar: History (Desktop) */}
        <aside className="hidden lg:block lg:col-span-3 order-2 lg:order-1 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <History size={16} aria-hidden="true" />
              <span>History ({history.length})</span>
            </h2>
            {history.length > 0 && (
              <button
                type="button"
                onClick={handleClearHistoryClick}
                aria-label={confirmClear ? 'Confirm clear all saved looks' : 'Clear all saved looks'}
                className={`inline-flex min-h-[44px] items-center gap-1 px-2.5 rounded-lg text-xs font-semibold transition-colors ${
                  confirmClear
                    ? 'bg-red-700 text-white'
                    : 'text-slate-600 hover:text-red-700 hover:bg-red-50 dark:text-slate-300 dark:hover:text-red-300 dark:hover:bg-red-950/40'
                }`}
              >
                <Trash2 size={13} aria-hidden="true" />
                <span>{confirmClear ? 'Confirm?' : 'Clear'}</span>
              </button>
            )}
          </div>
          <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
            {history.map((item) => (
              <HistoryItem
                key={item.id}
                item={item}
                isSelected={result.id === item.id}
                onSelect={onHistorySelect}
                onDelete={onDeleteHistoryItem}
              />
            ))}
          </div>
        </aside>

        {/* Main Result & Refinement */}
        <div className="lg:col-span-9 order-1 lg:order-2 space-y-5">
          {/* Mobile History Filmstrip */}
          {history.length > 0 && (
            <div className="lg:hidden space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                  <History size={14} aria-hidden="true" />
                  <span>History ({history.length})</span>
                </h2>
                <button
                  type="button"
                  onClick={handleClearHistoryClick}
                  aria-label={confirmClear ? 'Confirm clear all saved looks' : 'Clear all saved looks'}
                  className={`inline-flex min-h-[44px] items-center gap-1 px-2.5 rounded-lg text-xs font-semibold transition-colors ${
                    confirmClear
                      ? 'bg-red-700 text-white'
                      : 'text-slate-600 hover:text-red-700 dark:text-slate-300 dark:hover:text-red-300'
                  }`}
                >
                  <Trash2 size={13} aria-hidden="true" />
                  <span>{confirmClear ? 'Confirm?' : 'Clear'}</span>
                </button>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1 snap-x hide-scrollbar">
                {history.map((item) => (
                  <div key={item.id} className="snap-start shrink-0 w-44">
                    <HistoryItem
                      item={item}
                      isSelected={result.id === item.id}
                      onSelect={onHistorySelect}
                      onDelete={onDeleteHistoryItem}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Result image card with Original / Generated compare toggle */}
          <div className="rounded-xl border border-slate-200 bg-white p-2 sm:p-3 shadow-soft dark:border-slate-800 dark:bg-slate-900 space-y-2.5">
            {originalImage && (
              <div className="flex items-center justify-between gap-2 px-1">
                <div
                  role="group"
                  aria-label="Compare original and generated photos"
                  className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-950"
                >
                  <button
                    type="button"
                    aria-pressed={compareView === 'generated'}
                    onClick={() => setCompareView('generated')}
                    className={`min-h-[44px] rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                      compareView === 'generated'
                        ? 'bg-primary text-white'
                        : 'text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    Generated
                  </button>
                  <button
                    type="button"
                    aria-pressed={compareView === 'original'}
                    onClick={() => setCompareView('original')}
                    className={`min-h-[44px] rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                      compareView === 'original'
                        ? 'bg-primary text-white'
                        : 'text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    Original
                  </button>
                </div>
              </div>
            )}

            <img
              src={displayedImage}
              alt={displayedAlt}
              className="w-full h-auto rounded-lg bg-slate-100 dark:bg-slate-950"
            />
          </div>

          {/* Refinement Panel */}
          <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
            <PromptInput
              value={refinementText}
              onChange={setRefinementText}
              onImageUpload={setRefImage}
              image={refImage}
              onSubmit={submitRefinement}
              isGenerating={isRefining}
              inputClassName="min-h-[64px]"
              label="Refine this look"
              placeholder="Describe adjustments (e.g. shorten bangs, warmer honey blonde)..."
              submitLabel="Refine"
            />

            <RefinementTools
              selectedOptions={selectedRefinements}
              onToggle={toggleRefinement}
              disabled={isRefining}
            />
          </section>
        </div>
      </div>

      {/* Sticky Bottom Actions on Mobile */}
      <div className="safe-area-bottom fixed bottom-0 inset-x-0 z-45 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 sm:hidden">
        <div className="px-4 pt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={onRestart}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 rounded-xl border border-slate-300 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 text-xs font-semibold whitespace-nowrap"
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>New photo</span>
          </button>
          <button
            type="button"
            onClick={handleShare}
            aria-label="Share this look"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-300 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Share2 size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onCtaClick('book')}
            className="min-h-[44px] flex-1 px-3 rounded-xl bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 font-semibold text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Scissors size={14} aria-hidden="true" />
            <span>Brief</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="min-h-[44px] flex-1 px-3 rounded-xl bg-primary text-white hover:bg-primary-700 font-semibold text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Download size={14} aria-hidden="true" />
            <span>Save</span>
          </button>
        </div>
      </div>
    </div>
  );
};
