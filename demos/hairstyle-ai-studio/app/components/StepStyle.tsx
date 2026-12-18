import React, { useState, useEffect } from 'react';
import { Wand2, Sparkles, SlidersHorizontal, ChevronDown, ChevronUp, ArrowLeft } from 'lucide-react';
import { analyzeUserImage } from '../services/geminiService';
import { PromptInput } from './PromptInput';
import { StyleGrid } from './StyleGrid';
import { STYLE_PRINCIPLES, STYLES, LUCKY_PROMPTS } from '../data/styleOptions';
import { GenerationMode, OutputLayout, HairstyleOption } from '../types';
import { OUTPUT_LAYOUT_LABELS, GENERATION_MODE_LABELS } from '../services/geminiModels';

// Flatten the real preset catalog so the model recommends an id we can actually match.
const STYLE_CATALOG: HairstyleOption[] = STYLES.flatMap((section) =>
  section.items.map((item) => ({
    id: item.id,
    label: item.label,
    description: item.desc,
    category: 'style' as const,
  }))
);

interface StepStyleProps {
  onSelect: (style: string) => void;
  selectedStyle: string;
  customPrompt: string;
  setCustomPrompt: (val: string) => void;
  styleReferenceImage: string | null;
  onStyleImageChange: (base64: string | null) => void;
  userImage?: string | null;
  apiKey: string;
  onNext: () => void;
  onBack: () => void;
  generationMode: GenerationMode;
  onGenerationModeChange: (mode: GenerationMode) => void;
  outputLayout: OutputLayout;
  onOutputLayoutChange: (layout: OutputLayout) => void;
}

export const StepStyle: React.FC<StepStyleProps> = ({
  onSelect,
  selectedStyle,
  customPrompt,
  setCustomPrompt,
  styleReferenceImage,
  onStyleImageChange,
  userImage,
  apiKey,
  onNext,
  onBack,
  generationMode,
  onGenerationModeChange,
  outputLayout,
  onOutputLayoutChange,
}) => {
  const [activeTab, setActiveTab] = useState<'All' | 'Women' | 'Men'>('All');
  const [inputValue, setInputValue] = useState(customPrompt || selectedStyle);
  const [showOptions, setShowOptions] = useState(false);
  const [isRecommending, setIsRecommending] = useState(false);
  const [recommendationError, setRecommendationError] = useState('');

  useEffect(() => {
    setInputValue(customPrompt || selectedStyle);
  }, [selectedStyle, customPrompt]);

  const handleRecommend = async () => {
    if (!userImage || isRecommending) return;
    setIsRecommending(true);
    setRecommendationError('');
    try {
      const { recommendedStyleId } = await analyzeUserImage(apiKey, userImage, STYLE_CATALOG);
      const match = STYLES.flatMap((section) => section.items).find((item) => item.id === recommendedStyleId);
      if (!match) throw new Error('No matching style returned.');
      const value = `${match.label}: ${match.desc}`;
      setInputValue(value);
      setCustomPrompt('');
      onSelect(value);
    } catch {
      setRecommendationError('Could not suggest a style right now. You can pick any look below.');
    } finally {
      setIsRecommending(false);
    }
  };

  const handleInputChange = (val: string) => {
    setInputValue(val);
    setCustomPrompt(val);
    onSelect(val);
  };

  const handleAddToken = (token: string) => {
    let newVal = inputValue.trim();
    const tokenLower = token.toLowerCase();
    const exists = newVal.toLowerCase().includes(tokenLower);

    if (exists) {
      const escapedToken = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(^|,\\s*)${escapedToken}(,\\s*|$)`, 'i');
      newVal = newVal
        .replace(regex, (_match, p1, p2) => (p1 && p2 ? ', ' : ''))
        .trim();
      newVal = newVal.replace(/^,\s*/, '').replace(/,\s*$/, '').replace(/,\s*,/g, ',');
    } else {
      newVal = newVal ? `${newVal}, ${token}` : token;
    }
    handleInputChange(newVal);
  };

  const handleLucky = () => {
    const prompt = LUCKY_PROMPTS[Math.floor(Math.random() * LUCKY_PROMPTS.length)];
    setInputValue(prompt);
    setCustomPrompt(prompt);
    onSelect(prompt);
  };

  const hasContent = Boolean(selectedStyle.trim() || styleReferenceImage || inputValue.trim());

  const suggestChip = userImage ? (
    <button
      type="button"
      onClick={handleRecommend}
      disabled={isRecommending}
      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-primary-200 bg-primary-50 px-3 text-xs font-semibold text-primary-700 hover:bg-primary-100 disabled:opacity-60 dark:border-primary-800 dark:bg-primary-950/60 dark:text-primary-300 dark:hover:bg-primary-900/50 transition-colors"
    >
      <Sparkles size={14} aria-hidden="true" />
      <span>{isRecommending ? 'Suggesting…' : 'Suggest'}</span>
    </button>
  ) : null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Choose a style
        </h1>
        <button
          type="button"
          onClick={onBack}
          className="hidden sm:inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back</span>
        </button>
      </div>

      {/* Prompt + thumbnail */}
      <div className="flex gap-3 items-start">
        {userImage && (
          <div className="hidden sm:block shrink-0">
            <img
              src={userImage}
              alt="Your uploaded portrait"
              className="w-16 h-16 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
            />
          </div>
        )}

        <div className="flex-1 min-w-0 space-y-2">
          <PromptInput
            value={inputValue}
            onChange={handleInputChange}
            onImageUpload={onStyleImageChange}
            image={styleReferenceImage}
            enableSurpriseMe={true}
            onSurpriseMe={handleLucky}
            extraChipActions={suggestChip}
            onSubmit={onNext}
            submitLabel="Generate"
            hideSubmitOnMobile={true}
            disabledSubmit={!hasContent}
            label="Describe a style or pick one below"
            placeholder="Describe a cut, length, texture, or color..."
          />
          {recommendationError && (
            <p role="alert" className="text-xs font-medium text-red-700 dark:text-red-300">
              {recommendationError}
            </p>
          )}
        </div>
      </div>

      {/* Visual Preset Catalog */}
      <StyleGrid
        activeTab={activeTab}
        onTabChange={setActiveTab}
        selectedStyle={inputValue}
        onSelect={(val) => {
          setInputValue(val);
          setCustomPrompt('');
          onSelect(val);
        }}
      />

      {/* Single collapsed Options disclosure (Output layout, Quality, Style tags) */}
      <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-3 sm:p-4">
        <button
          type="button"
          aria-expanded={showOptions}
          onClick={() => setShowOptions(!showOptions)}
          className="min-h-[44px] w-full flex items-center justify-between gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:text-primary dark:hover:text-primary-400 transition-colors"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal size={16} className="text-slate-600 dark:text-slate-300" aria-hidden="true" />
            <span>Options</span>
            <span className="text-xs font-normal text-slate-600 dark:text-slate-300 hidden sm:inline">
              ({GENERATION_MODE_LABELS[generationMode].label} · {OUTPUT_LAYOUT_LABELS[outputLayout]})
            </span>
          </span>
          {showOptions ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
        </button>

        {showOptions && (
          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-5 animate-fadeIn">
            {/* Quality */}
            <div className="space-y-2">
              <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-200">Quality</h2>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(GENERATION_MODE_LABELS) as GenerationMode[]).map((modeOption) => (
                  <button
                    key={modeOption}
                    type="button"
                    aria-pressed={generationMode === modeOption}
                    onClick={() => onGenerationModeChange(modeOption)}
                    className={`min-h-[44px] rounded-xl border px-3 py-2 text-left transition-colors ${
                      generationMode === modeOption
                        ? 'border-primary bg-primary text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200'
                    }`}
                  >
                    <span className="block text-sm font-semibold">{GENERATION_MODE_LABELS[modeOption].label}</span>
                    <span
                      className={`block text-xs ${
                        generationMode === modeOption ? 'text-primary-100' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {GENERATION_MODE_LABELS[modeOption].desc}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Output layout */}
            <div className="space-y-2">
              <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-200">Output layout</h2>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(OUTPUT_LAYOUT_LABELS) as OutputLayout[]).map((layout) => (
                  <button
                    key={layout}
                    type="button"
                    aria-pressed={outputLayout === layout}
                    onClick={() => onOutputLayoutChange(layout)}
                    className={`min-h-[44px] rounded-xl border px-2 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                      outputLayout === layout
                        ? 'border-primary bg-primary text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200'
                    }`}
                  >
                    {OUTPUT_LAYOUT_LABELS[layout]}
                  </button>
                ))}
              </div>
            </div>

            {/* Optional style tags */}
            <div className="space-y-2">
              <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-200">Style tags</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {STYLE_PRINCIPLES.map((category) => (
                  <div
                    key={category.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-950/50"
                  >
                    <div className="flex items-center gap-1.5 mb-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                      <category.icon size={13} className="text-primary dark:text-primary-400" aria-hidden="true" />
                      <span>{category.label}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {category.options.map((option) => {
                        const isSelected = inputValue.toLowerCase().includes(option.toLowerCase());
                        return (
                          <button
                            key={option}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => handleAddToken(option)}
                            className={`min-h-[44px] inline-flex items-center text-xs font-medium px-2.5 py-1 rounded-lg border transition-colors ${
                              isSelected
                                ? 'bg-primary border-primary text-white'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Sticky Bottom Actions on Mobile */}
      <div className="safe-area-bottom fixed bottom-0 inset-x-0 z-45 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 sm:hidden">
        <div className="px-4 pt-3 flex gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] px-4 py-2.5 rounded-xl font-semibold text-sm border border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Back
          </button>
          <button
            type="button"
            disabled={!hasContent}
            onClick={onNext}
            className={`min-h-[44px] flex-1 flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-colors ${
              hasContent
                ? 'bg-primary text-white hover:bg-primary-700'
                : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400 cursor-not-allowed'
            }`}
          >
            <Wand2 size={16} aria-hidden="true" />
            <span>Generate</span>
          </button>
        </div>
      </div>
    </div>
  );
};
