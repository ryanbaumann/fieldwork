import React, { useEffect, useRef, useState } from 'react';
import { X, Printer, MapPin, Scissors } from 'lucide-react';
import { GeneratedImage } from '../types';
import { MarkdownText } from './MarkdownText';

interface SalonBriefModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: GeneratedImage | null;
  referenceImage?: string | null;
}

export const SalonBriefModal: React.FC<SalonBriefModalProps> = ({
  isOpen,
  onClose,
  result,
  referenceImage,
}) => {
  const [notes, setNotes] = useState('');
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    previouslyFocused.current = document.activeElement as HTMLElement;
    closeRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      previouslyFocused.current?.focus();
    };
  }, [isOpen]);

  if (!isOpen || !result) return null;

  const mapsUrl = 'https://www.google.com/maps/search/hair+salon+near+me';

  return (
    <div
      className="salon-brief-modal fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/60 animate-fadeIn"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="salon-brief-title"
        className="salon-brief-dialog bg-white dark:bg-slate-900 rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto border border-slate-200 dark:border-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="salon-brief-body relative p-5 sm:p-6">
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close salon brief"
            className="absolute right-3 top-3 inline-flex min-w-[44px] min-h-[44px] items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white transition-colors no-print"
          >
            <X size={20} aria-hidden="true" />
          </button>

          <div className="flex items-center gap-2.5 mb-4 pr-10 no-print">
            <div className="w-9 h-9 bg-primary-50 dark:bg-primary-950 text-primary dark:text-primary-400 rounded-xl flex items-center justify-center shrink-0">
              <Scissors size={18} aria-hidden="true" />
            </div>
            <div>
              <h2 id="salon-brief-title" className="text-lg font-bold text-slate-900 dark:text-white">
                Salon brief
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Print or save this brief to show your stylist.
              </p>
            </div>
          </div>

          <div className="salon-brief-print space-y-4 rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50 dark:bg-slate-950/50">
            <div className="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <img src={result.url} alt="Target hairstyle" className="w-full h-auto" />
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Look</p>
              <div className="text-base font-bold text-slate-900 dark:text-white">
                <MarkdownText text={result.title || 'Custom Hairstyle'} />
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Style details</p>
              <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
                {result.prompt || 'Not provided'}
              </p>
            </div>

            {result.outputLayout && (
              <div>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Reference layout</p>
                <p className="text-sm text-slate-800 dark:text-slate-200 capitalize">
                  {result.outputLayout.replace('-', ' / ')}
                </p>
              </div>
            )}

            {referenceImage && (
              <div>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Inspiration reference</p>
                <img
                  src={referenceImage}
                  alt="Inspiration reference"
                  className="mt-1 w-24 h-24 object-cover rounded-lg border border-slate-200 dark:border-slate-800"
                />
              </div>
            )}

            <div>
              <label htmlFor="salon-notes" className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Notes for your stylist
              </label>
              <textarea
                id="salon-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="e.g. keep length below the shoulders, low-maintenance…"
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-base sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400"
              />
            </div>
          </div>

          <div className="mt-5 flex flex-col sm:flex-row gap-2 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex-1 min-h-[44px] flex items-center justify-center gap-2 py-2.5 px-4 bg-primary hover:bg-primary-700 text-white font-semibold text-sm rounded-xl transition-colors"
            >
              <Printer size={16} aria-hidden="true" />
              <span>Print / Save PDF</span>
            </button>
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-h-[44px] flex items-center justify-center gap-2 py-2.5 px-4 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200 text-white font-semibold text-sm rounded-xl transition-colors"
            >
              <MapPin size={16} aria-hidden="true" />
              <span>Find salons nearby</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
