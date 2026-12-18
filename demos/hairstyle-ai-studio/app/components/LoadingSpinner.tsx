import React from 'react';

interface LoadingSpinnerProps {
  progress?: number;
  message?: string;
  subMessage?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  progress,
  message,
  subMessage,
  size = 'md',
  className = '',
}) => {
  const isIndeterminate = progress === undefined;
  const currentProgress = progress ?? 0;

  const sizeClasses = {
    sm: 'w-7 h-7',
    md: 'w-11 h-11',
    lg: 'w-11 h-11',
  };

  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      <div className={`relative ${sizeClasses[size]} ${isIndeterminate ? 'animate-spin' : ''}`}>
        <svg className="w-full h-full -rotate-90" viewBox="0 0 44 44" aria-hidden="true">
          <circle
            cx="22"
            cy="22"
            r="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            className="text-slate-200 dark:text-slate-700"
          />
          <circle
            cx="22"
            cy="22"
            r="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={113.1}
            strokeDashoffset={isIndeterminate ? 113.1 * 0.72 : 113.1 - (113.1 * currentProgress) / 100}
            className="text-primary dark:text-primary-400 transition-all duration-300 ease-linear"
          />
        </svg>
      </div>
      {message && (
        <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white text-center">
          {message}
        </h2>
      )}
      {subMessage && (
        <p className="mt-1 text-slate-600 dark:text-slate-300 text-sm text-center">
          {subMessage}
        </p>
      )}
    </div>
  );
};
