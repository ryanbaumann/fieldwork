import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, X } from 'lucide-react';

interface GeminiKeyDialogProps {
  isOpen: boolean;
  hasPersonalKey: boolean;
  onClose: () => void;
  onConnect: (apiKey: string) => Promise<boolean>;
  onDisconnect: () => void;
}

export const GeminiKeyDialog = ({
  isOpen,
  hasPersonalKey,
  onClose,
  onConnect,
  onDisconnect,
}: GeminiKeyDialogProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const [keyInput, setKeyInput] = useState('');
  const [isVisible, setIsVisible] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    previouslyFocusedRef.current = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    setError('');
    const focusFrame = window.requestAnimationFrame(() => inputRef.current?.focus());
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      window.removeEventListener('keydown', onKeyDown);
      previouslyFocusedRef.current?.focus();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/60 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="gemini-key-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-t-xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary dark:bg-primary-950 dark:text-primary-400">
              <KeyRound size={20} aria-hidden="true" />
            </span>
            <h2 id="gemini-key-title" className="text-lg font-bold text-slate-900 dark:text-white">
              {hasPersonalKey ? 'Personal Gemini key connected' : 'Use your Gemini API key'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex min-w-[44px] min-h-[44px] shrink-0 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Close API key dialog"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {hasPersonalKey ? (
          <div className="mt-5 space-y-4">
            <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
              <CheckCircle2 size={18} aria-hidden="true" />
              Validated for this tab only
            </p>
            <button
              type="button"
              onClick={() => {
                onDisconnect();
                onClose();
              }}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Disconnect and use the shared tier
            </button>
          </div>
        ) : (
          <form
            className="mt-5"
            onSubmit={async (event) => {
              event.preventDefault();
              setError('');
              const trimmed = keyInput.trim();
              if (!/^[\x21-\x7E]{20,200}$/.test(trimmed)) {
                setError('Key format looks invalid (expected 20–200 visible characters with no spaces).');
                return;
              }
              setIsValidating(true);
              try {
                const connected = await onConnect(trimmed);
                if (!connected) {
                  setError('Gemini rejected that key. Check that it is active and try again.');
                  return;
                }
                setKeyInput('');
              } catch (validationError) {
                setError(
                  validationError instanceof Error
                    ? validationError.message
                    : 'Gemini could not validate that key.'
                );
              } finally {
                setIsValidating(false);
              }
            }}
          >
            <label htmlFor="gemini-api-key" className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
              Gemini API key
            </label>
            <div className="relative mt-2">
              <input
                ref={inputRef}
                id="gemini-api-key"
                type={isVisible ? 'text' : 'password'}
                value={keyInput}
                onChange={(event) => {
                  setKeyInput(event.target.value);
                  setError('');
                }}
                autoComplete="off"
                spellCheck={false}
                aria-describedby="gemini-key-help gemini-key-error"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 pr-12 font-mono text-base sm:text-sm text-slate-900 placeholder:text-slate-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-400"
                placeholder="Paste your key"
              />
              <button
                type="button"
                onClick={() => setIsVisible((visible) => !visible)}
                className="absolute inset-y-0 right-0 flex min-w-[44px] min-h-[44px] items-center justify-center text-slate-600 dark:text-slate-300"
                aria-label={isVisible ? 'Hide API key' : 'Show API key'}
              >
                {isVisible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>
            <p id="gemini-key-help" className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Validated once without generating an image. Held in this tab’s memory only.{' '}
              <a
                className="inline-flex min-h-[44px] items-center py-1 font-semibold text-primary underline underline-offset-2 dark:text-primary-400"
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
              >
                Create a key ↗
              </a>
            </p>
            <p id="gemini-key-error" role="alert" className="mt-1 min-h-5 text-xs font-medium text-red-700 dark:text-red-300">
              {error}
            </p>
            <button
              type="submit"
              disabled={isValidating || !keyInput.trim()}
              className="mt-2 min-h-[44px] w-full rounded-xl bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-600 dark:disabled:bg-slate-800 dark:disabled:text-slate-400"
            >
              {isValidating ? 'Checking key…' : 'Validate and connect'}
            </button>
          </form>
        )}
      </section>
    </div>
  );
};
