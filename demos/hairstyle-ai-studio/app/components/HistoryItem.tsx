import React, { useState } from 'react';
import { X } from 'lucide-react';
import { GeneratedImage } from '../types';
import { MarkdownText } from './MarkdownText';

interface HistoryItemProps {
  item: GeneratedImage;
  isSelected: boolean;
  onSelect: (item: GeneratedImage) => void;
  onDelete: (id: string, e: React.MouseEvent) => void;
}

export const HistoryItem: React.FC<HistoryItemProps> = ({ item, isSelected, onSelect, onDelete }) => {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const label =
    item.title?.split(' ').slice(0, 3).join(' ') ||
    item.prompt.split(/[-:]/)[0].split(' ').slice(0, 3).join(' ') ||
    'Custom Look';

  return (
    <div
      className={`group flex items-center gap-1 rounded-xl border p-1 transition-colors ${
        isSelected
          ? 'border-primary bg-primary-50/70 dark:border-primary-400 dark:bg-primary-950/40'
          : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
      }`}
    >
      <button
        type="button"
        onClick={() => onSelect(item)}
        aria-pressed={isSelected}
        className="flex flex-1 min-w-0 min-h-[44px] items-center gap-2.5 rounded-lg p-1 text-left"
      >
        <img
          src={item.url}
          alt={label}
          className="h-11 w-11 shrink-0 rounded-lg object-cover bg-slate-100 dark:bg-slate-800"
        />
        <div className="flex-1 min-w-0">
          <div className="text-xs font-semibold text-slate-900 dark:text-white truncate leading-tight">
            <MarkdownText text={label} />
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 truncate">
            {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
      </button>

      <button
        type="button"
        onClick={(e) => {
          if (confirmDelete) {
            onDelete(item.id, e);
          } else {
            setConfirmDelete(true);
            window.setTimeout(() => setConfirmDelete(false), 3000);
          }
        }}
        className={`inline-flex min-w-[44px] min-h-[44px] shrink-0 items-center justify-center rounded-lg transition-colors opacity-100 sm:opacity-75 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 ${
          confirmDelete
            ? 'bg-red-700 text-white'
            : 'text-slate-600 hover:bg-red-50 hover:text-red-700 dark:text-slate-300 dark:hover:bg-red-950/40 dark:hover:text-red-300'
        }`}
        title={confirmDelete ? 'Tap again to delete' : 'Delete look'}
        aria-label={confirmDelete ? `Confirm delete ${label}` : `Delete ${label}`}
      >
        <X size={15} aria-hidden="true" />
      </button>
    </div>
  );
};
