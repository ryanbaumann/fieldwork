import React, { useEffect, useState } from 'react';
import { LoadingSpinner } from './LoadingSpinner';
import { X } from 'lucide-react';

interface LoadingViewProps {
  userImage?: string | null;
  prompt?: string;
  onCancel?: () => void;
}

export const LoadingView: React.FC<LoadingViewProps> = ({ userImage, prompt, onCancel }) => {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    setElapsedSeconds(0);
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [prompt]);

  return (
    <div
      className="mx-auto flex min-h-[55dvh] w-full max-w-xl flex-col items-center justify-center px-4 py-8 animate-fadeIn"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="flex min-h-[260px] w-full flex-col items-center justify-center gap-5 rounded-xl border border-slate-200 bg-white p-6 text-center shadow-soft dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="flex items-center gap-4">
          {userImage && (
            <img
              src={userImage}
              alt="Source portrait"
              className="h-14 w-14 rounded-xl border border-slate-200 object-cover dark:border-slate-700"
            />
          )}
          <LoadingSpinner size="md" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Generating your hairstyle
          </h1>
          {prompt && (
            <p className="mx-auto max-w-md rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-800 dark:bg-slate-800 dark:text-slate-200">
              {prompt}
            </p>
          )}
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Usually takes 15–45 seconds · {elapsedSeconds}s elapsed
          </p>
        </div>

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 transition-colors hover:border-red-300 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-red-700 dark:hover:text-red-300 dark:focus-visible:ring-primary-400"
          >
            <X size={16} aria-hidden="true" />
            Cancel
          </button>
        )}
      </div>
    </div>
  );
};
