import React, { useRef, useState } from 'react';
import { Ruler, Palette, Layers, Scissors } from 'lucide-react';

export const REFINEMENT_TOOLS = [
  {
    id: 'length',
    label: 'Length',
    icon: Ruler,
    options: ['Trim ends', 'Shoulder length', 'Chin length', 'Short pixie', 'Long extensions'],
  },
  {
    id: 'color',
    label: 'Color',
    icon: Palette,
    options: ['Lighter', 'Darker', 'Warmer tone', 'Cooler tone', 'Add highlights', 'Root shadow'],
  },
  {
    id: 'texture',
    label: 'Texture',
    icon: Layers,
    options: ['More volume', 'Less volume', 'Smoother', 'Messier', 'Defined curls'],
  },
  {
    id: 'cut',
    label: 'Cut Details',
    icon: Scissors,
    options: ['Add bangs', 'Curtain bangs', 'Face framing', 'Blunt cut', 'Razored edges'],
  },
];

interface RefinementToolsProps {
  selectedOptions: string[];
  onToggle: (option: string) => void;
  disabled?: boolean;
}

export const RefinementTools: React.FC<RefinementToolsProps> = ({ selectedOptions, onToggle, disabled }) => {
  const [activeTab, setActiveTab] = useState<string>('length');
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const activeTool = REFINEMENT_TOOLS.find((t) => t.id === activeTab) || REFINEMENT_TOOLS[0];

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (disabled) return;
    const count = REFINEMENT_TOOLS.length;
    let nextIndex: number | null = null;

    if (e.key === 'ArrowRight') {
      nextIndex = (index + 1) % count;
    } else if (e.key === 'ArrowLeft') {
      nextIndex = (index - 1 + count) % count;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = count - 1;
    }

    if (nextIndex === null) return;
    e.preventDefault();
    const nextTool = REFINEMENT_TOOLS[nextIndex];
    setActiveTab(nextTool.id);
    tabRefs.current[nextTool.id]?.focus();
  };

  return (
    <div className="mt-4 space-y-3">
      <div
        role="tablist"
        aria-label="Refinement categories"
        className="flex gap-1.5 overflow-x-auto pb-2 border-b border-slate-200 dark:border-slate-800 hide-scrollbar"
      >
        {REFINEMENT_TOOLS.map((tool, index) => {
          const Icon = tool.icon;
          const isActive = tool.id === activeTab;
          const selectedCount = tool.options.filter((opt) => selectedOptions.includes(opt)).length;

          return (
            <button
              key={tool.id}
              ref={(el) => {
                tabRefs.current[tool.id] = el;
              }}
              id={`refine-tab-${tool.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`refine-panel-${tool.id}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActiveTab(tool.id)}
              onKeyDown={(e) => handleTabKeyDown(e, index)}
              disabled={disabled}
              className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap border shrink-0 ${
                isActive
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-800 dark:hover:border-slate-700'
              }`}
            >
              <Icon size={13} aria-hidden="true" />
              <span>{tool.label}</span>
              {selectedCount > 0 && (
                <span className="inline-flex h-4 min-w-4 px-1 rounded-full bg-primary text-white text-[10px] items-center justify-center font-bold">
                  {selectedCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div
        id={`refine-panel-${activeTool.id}`}
        role="tabpanel"
        aria-labelledby={`refine-tab-${activeTool.id}`}
        className="flex flex-wrap gap-2 py-1"
      >
        {activeTool.options.map((option) => {
          const isSelected = selectedOptions.includes(option);
          return (
            <button
              key={option}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onToggle(option)}
              disabled={disabled}
              className={`min-h-[44px] inline-flex items-center text-xs px-3.5 py-1.5 rounded-xl border transition-colors whitespace-nowrap font-medium ${
                isSelected
                  ? 'bg-primary border-primary text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-slate-300 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-200 dark:hover:border-slate-700'
              }`}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
};
