import React from 'react';
import { Check } from 'lucide-react';
import { STYLES } from '../data/styleOptions';
import { PresetImage } from './PresetImage';

interface StyleGridProps {
  onSelect: (style: string) => void;
  selectedStyle?: string;
  activeTab: 'All' | 'Women' | 'Men';
  onTabChange: (tab: 'All' | 'Women' | 'Men') => void;
  title?: string;
}

export const StyleGrid: React.FC<StyleGridProps> = ({
  onSelect,
  selectedStyle = '',
  activeTab,
  onTabChange,
  title,
}) => {
  const CategoryHeading = title ? 'h3' : 'h2';
  const ItemHeading = title ? 'h4' : 'h3';

  const filteredStyles = STYLES.filter((section) => {
    if (activeTab === 'All') return true;
    if (activeTab === 'Women') return section.category.includes('Women');
    if (activeTab === 'Men') return section.category.includes('Men');
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          {title && <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h2>}
          <div className="inline-flex gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
            {(['All', 'Women', 'Men'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => onTabChange(tab)}
                aria-pressed={activeTab === tab}
                className={`min-h-[44px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  activeTab === tab
                    ? 'bg-primary text-white'
                    : 'text-slate-700 hover:text-slate-900 hover:bg-white/70 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300 hidden sm:block">
          Pick a preset or write your own above
        </p>
      </div>

      <div className="space-y-6">
        {filteredStyles.map((section) => (
          <section key={section.category} className="space-y-2.5">
            <CategoryHeading className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              {section.category}
            </CategoryHeading>

            {/* Horizontal scroll filmstrip inside container on mobile; grid on sm+ */}
            <div className="flex sm:grid overflow-x-auto sm:overflow-visible gap-3 pb-2 sm:pb-0 snap-x sm:snap-none hide-scrollbar sm:grid-cols-2 lg:grid-cols-4">
              {section.items.map((item) => {
                const isSelected = String(selectedStyle || '').includes(item.label);

                return (
                  <button
                    type="button"
                    key={item.id}
                    aria-pressed={isSelected}
                    aria-label={`${isSelected ? 'Selected' : 'Select'} ${item.label}: ${item.desc}`}
                    onClick={() => onSelect(`${item.label}: ${item.desc}`)}
                    className={`relative group rounded-xl overflow-hidden text-left bg-white dark:bg-slate-900 transition-colors snap-start shrink-0 w-[200px] sm:w-auto sm:shrink ${
                      isSelected
                        ? 'border-2 border-primary ring-2 ring-primary/20'
                        : 'border border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className="aspect-[4/3] relative overflow-hidden bg-slate-100 dark:bg-slate-800">
                      <PresetImage src={item.img} alt={item.label} />
                      {isSelected && (
                        <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-lg bg-primary px-2 py-1 text-[11px] font-semibold text-white shadow-sm">
                          <Check size={12} strokeWidth={2.5} aria-hidden="true" />
                          <span>Selected</span>
                        </span>
                      )}
                    </div>

                    <div className="p-3 bg-white dark:bg-slate-900">
                      <ItemHeading className="text-slate-900 dark:text-white font-semibold text-sm leading-tight">
                        {item.label}
                      </ItemHeading>
                      <p className="text-slate-600 dark:text-slate-300 text-xs leading-snug mt-0.5 line-clamp-1">
                        {item.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};
