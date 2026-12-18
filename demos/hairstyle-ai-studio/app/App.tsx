import React, { useEffect } from 'react';
import { ThemeToggle } from './components/ThemeToggle';
import { StepUpload } from './components/StepUpload';
import { StepStyle } from './components/StepStyle';
import { StepResult } from './components/StepResult';
import { SalonBriefModal } from './components/SalonBriefModal';
import { LoadingView } from './components/LoadingView';
import { GeminiKeyDialog } from './components/GeminiKeyDialog';
import { useAppFlow } from './hooks/useAppFlow';
import { ShieldAlert, KeyRound, Code2 } from 'lucide-react';

const FIELDWORK_URL = '/';
const SOURCE_URL = 'https://github.com/ryanbaumann/fieldwork/tree/main/demos/hairstyle-ai-studio';

export const App = () => {
  const {
    state,
    setState,
    apiKey,
    hasKey,
    freeTier,
    isKeyDialogRequested,
    setIsKeyDialogRequested,
    handleSelectKey,
    forgetApiKey,
    updateImages,
    clearImage,
    handleGenerate,
    handleRefine,
    cancelGeneration,
    isRefining,
    handleDeleteHistoryItem,
    handleClearHistory,
    navigateTo,
    refinementPrompt,
  } = useAppFlow();

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    const useDark =
      savedTheme === 'dark' ||
      (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', useDark);
    document.documentElement.style.colorScheme = useDark ? 'dark' : 'light';
  }, []);

  const canGoToStyle = !!state.images.front;
  const canGoToResult = !!state.generatedResult;

  const quotaLabel = hasKey
    ? 'Personal key'
    : freeTier?.enabled
      ? `${freeTier.remaining}/${freeTier.limit}`
      : 'Add key';

  const quotaAriaLabel = hasKey
    ? 'Personal Gemini API key connected. Open key settings.'
    : freeTier?.enabled
      ? `${freeTier.remaining} of ${freeTier.limit} free generations left today. Open Gemini API key settings.`
      : 'Shared tier unavailable. Add your Gemini API key.';

  return (
    <div className="min-h-[100dvh] bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      {/* Sticky Single-Line Header */}
      <header className="sticky top-0 z-50 w-full bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-2.5 sm:px-6 py-2">
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
            <a
              href={FIELDWORK_URL}
              className="inline-flex min-h-[44px] items-center rounded-lg px-1.5 sm:px-2 text-xs sm:text-sm font-semibold text-slate-700 hover:text-primary dark:text-slate-200 dark:hover:text-primary-400 whitespace-nowrap shrink-0"
            >
              ← Fieldwork
            </a>
            <span className="h-4 w-px bg-slate-200 dark:bg-slate-700 shrink-0" aria-hidden="true" />
            <span className="text-sm sm:text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap truncate">
              Hairstyle Studio
            </span>
          </div>

          {/* Desktop 3-step indicator */}
          <nav aria-label="Progress" className="hidden md:flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-950 p-1 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => navigateTo('upload')}
              aria-current={state.step === 'upload' ? 'step' : undefined}
              className={`min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-semibold transition-colors ${
                state.step === 'upload'
                  ? 'bg-white text-primary shadow-soft dark:bg-slate-800 dark:text-primary-400'
                  : 'text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <span>1 Photo</span>
            </button>
            <span className="text-slate-400 dark:text-slate-500 text-xs" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => navigateTo('style')}
              disabled={!canGoToStyle}
              aria-current={state.step === 'style' ? 'step' : undefined}
              className={`min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-semibold transition-colors ${
                state.step === 'style'
                  ? 'bg-white text-primary shadow-soft dark:bg-slate-800 dark:text-primary-400'
                  : 'text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              } ${!canGoToStyle ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <span>2 Style</span>
            </button>
            <span className="text-slate-400 dark:text-slate-500 text-xs" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => navigateTo('result')}
              disabled={!canGoToResult}
              aria-current={state.step === 'result' ? 'step' : undefined}
              className={`min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-semibold transition-colors ${
                state.step === 'result'
                  ? 'bg-white text-primary shadow-soft dark:bg-slate-800 dark:text-primary-400'
                  : 'text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              } ${!canGoToResult ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <span>3 Result</span>
            </button>
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsKeyDialogRequested(true)}
              aria-label={quotaAriaLabel}
              className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                hasKey
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                  : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <KeyRound size={14} aria-hidden="true" />
              <span className={hasKey ? 'hidden sm:inline' : ''}>{quotaLabel}</span>
              {hasKey && <span className="sm:hidden">Key</span>}
            </button>
            <ThemeToggle />
          </div>
        </div>

        {/* Mobile 3-step indicator */}
        <nav
          aria-label="Progress"
          className="md:hidden flex items-center justify-center gap-1.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 text-xs font-semibold"
        >
          <button
            type="button"
            onClick={() => navigateTo('upload')}
            aria-current={state.step === 'upload' ? 'step' : undefined}
            className={`min-h-[44px] px-2 ${
              state.step === 'upload'
                ? 'text-primary dark:text-primary-400 underline underline-offset-4'
                : 'text-slate-700 dark:text-slate-300'
            }`}
          >
            1 Photo
          </button>
          <span className="text-slate-500 dark:text-slate-400" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => navigateTo('style')}
            disabled={!canGoToStyle}
            aria-current={state.step === 'style' ? 'step' : undefined}
            className={`min-h-[44px] px-2 ${
              state.step === 'style'
                ? 'text-primary dark:text-primary-400 underline underline-offset-4'
                : 'text-slate-700 dark:text-slate-300'
            } ${!canGoToStyle ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            2 Style
          </button>
          <span className="text-slate-500 dark:text-slate-400" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => navigateTo('result')}
            disabled={!canGoToResult}
            aria-current={state.step === 'result' ? 'step' : undefined}
            className={`min-h-[44px] px-2 ${
              state.step === 'result'
                ? 'text-primary dark:text-primary-400 underline underline-offset-4'
                : 'text-slate-700 dark:text-slate-300'
            } ${!canGoToResult ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            3 Result
          </button>
        </nav>
      </header>

      <main id="main-content" className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-8 flex-1">
        {state.errorMessage && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
          >
            <ShieldAlert size={18} className="mt-0.5 shrink-0 text-red-700 dark:text-red-300" aria-hidden="true" />
            <div className="flex-1 text-sm">
              <p className="font-semibold">Generation error</p>
              <p className="mt-0.5 text-xs sm:text-sm">{state.errorMessage}</p>
              {!apiKey && (
                <button
                  type="button"
                  onClick={() => setIsKeyDialogRequested(true)}
                  className="mt-2 inline-flex min-h-[44px] items-center font-semibold text-xs sm:text-sm text-red-800 underline underline-offset-4 dark:text-red-200"
                >
                  Connect your Gemini API key
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setState((prev) => ({ ...prev, errorMessage: null }))}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-2 text-xs font-semibold hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {state.step === 'upload' && (
          <StepUpload
            images={state.images}
            history={state.history}
            onUpload={updateImages}
            onClear={clearImage}
            onNext={() => setState((prev) => ({ ...prev, step: 'style' }))}
            onJumpToResult={(result) => setState((prev) => ({ ...prev, step: 'result', generatedResult: result }))}
          />
        )}

        {state.step === 'style' && (
          <StepStyle
            selectedStyle={state.selectedStyle}
            customPrompt={state.customPrompt}
            setCustomPrompt={(val) => setState((prev) => ({ ...prev, customPrompt: val }))}
            onSelect={(style) => setState((prev) => ({ ...prev, selectedStyle: style }))}
            styleReferenceImage={state.styleReferenceImage}
            onStyleImageChange={(val) => setState((prev) => ({ ...prev, styleReferenceImage: val }))}
            userImage={state.images.front}
            apiKey={apiKey}
            onNext={() => handleGenerate()}
            onBack={() => setState((prev) => ({ ...prev, step: 'upload' }))}
            generationMode={state.generationMode}
            onGenerationModeChange={(generationMode) => setState((prev) => ({ ...prev, generationMode }))}
            outputLayout={state.outputLayout}
            onOutputLayoutChange={(outputLayout) => setState((prev) => ({ ...prev, outputLayout }))}
          />
        )}

        {state.step === 'generating' && (
          <LoadingView
            userImage={state.images.front}
            prompt={state.customPrompt || state.selectedStyle}
            onCancel={cancelGeneration}
          />
        )}

        {state.step === 'result' && state.generatedResult && (
          <StepResult
            result={state.generatedResult}
            originalImage={state.images.front}
            history={state.history}
            onHistorySelect={(item) => setState((prev) => ({ ...prev, generatedResult: item }))}
            onRestart={() => setState((prev) => ({ ...prev, step: 'upload' }))}
            onRefine={(text, refImage) => handleRefine(text, refImage)}
            isRefining={isRefining}
            refinementPrompt={refinementPrompt}
            onCancelRefinement={cancelGeneration}
            onCtaClick={() => setState((prev) => ({ ...prev, isSalonBriefOpen: true }))}
            onDeleteHistoryItem={handleDeleteHistoryItem}
            onClearHistory={handleClearHistory}
          />
        )}
      </main>

      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 pb-[calc(6.5rem+env(safe-area-inset-bottom))] sm:pb-6 mt-auto">
        <footer className="flex items-center justify-center gap-3 py-3 text-center text-xs text-slate-600 dark:text-slate-300 border-t border-slate-200 dark:border-slate-800">
          <span>© {new Date().getFullYear()} Hairstyle AI Studio</span>
          <span aria-hidden="true">·</span>
          <a
            className="inline-flex min-h-[44px] items-center gap-1 font-semibold hover:text-primary dark:hover:text-primary-400"
            href={SOURCE_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Code2 size={13} aria-hidden="true" />
            <span>Source</span>
          </a>
        </footer>
      </div>

      <SalonBriefModal
        isOpen={state.isSalonBriefOpen}
        onClose={() => setState((prev) => ({ ...prev, isSalonBriefOpen: false }))}
        result={state.generatedResult}
        referenceImage={state.styleReferenceImage}
      />
      <GeminiKeyDialog
        isOpen={isKeyDialogRequested}
        hasPersonalKey={hasKey}
        onClose={() => setIsKeyDialogRequested(false)}
        onConnect={handleSelectKey}
        onDisconnect={forgetApiKey}
      />
    </div>
  );
};
