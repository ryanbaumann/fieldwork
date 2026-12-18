import React, { useState, useRef, useEffect } from 'react';
import {
  VisualMode,
  AspectRatio,
  ImageModelOption,
  InfographicAnalysis,
  HistoryItem,
} from './types.ts';
import { prepareInfographic, renderInfographic, refineInfographic } from './services/api.ts';
import {
  createHistoryItem,
  formatTruncatedText,
  getModeLabel,
  isAbortError,
  isRateLimitOrQuotaError,
} from './utils/studio.ts';
import { Header } from './components/Header.tsx';
import { GeminiKeyDialog } from './components/GeminiKeyDialog.tsx';
import { TopicInput } from './components/TopicInput.tsx';
import { ResearchPlanView, PaletteSwatches } from './components/ResearchPlanView.tsx';
import { ResultView } from './components/ResultView.tsx';
import { RefineSection } from './components/RefineSection.tsx';
import { AlertCircle, Check, ChevronDown, History, Loader2, Wand2 } from 'lucide-react';

export const App: React.FC = () => {
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [isKeyDialogOpen, setIsKeyDialogOpen] = useState(false);

  const [topic, setTopic] = useState('');
  const [mode, setMode] = useState<VisualMode>('data-story');
  const [aspect, setAspect] = useState<AspectRatio>('16:9');
  const [imageModel, setImageModel] = useState<ImageModelOption>('gemini-3.1-flash-lite-image');
  const [instructions, setInstructions] = useState('');

  // Workflow states
  const [isPlanning, setIsPlanning] = useState(false);
  const [isRendering, setIsRendering] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [currentAnalysis, setCurrentAnalysis] = useState<InfographicAnalysis | null>(null);
  const [currentPrompt, setCurrentPrompt] = useState<string | null>(null);
  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [currentRenderModel, setCurrentRenderModel] = useState<string>('gemini-3.1-flash-lite-image');

  // Session history
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const abortControllerRef = useRef<AbortController | null>(null);
  const outputColRef = useRef<HTMLDivElement>(null);

  const isBusy = isPlanning || isRendering || isRefining;

  useEffect(() => {
    if (!isBusy) return;

    setElapsedSeconds(0);
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isBusy]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const scrollOutputIntoViewOnMobile = () => {
    if (typeof window === 'undefined' || window.innerWidth >= 1024) return;
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    outputColRef.current?.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  const handleCancel = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
  };

  const handleApiError = (err: unknown, fallbackMessage: string) => {
    if (isAbortError(err)) {
      return;
    }
    if (isRateLimitOrQuotaError(err)) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Daily allowance reached. Connect your Gemini API key to continue.';
      setErrorMessage(msg);
      setIsKeyDialogOpen(true);
    } else if (err instanceof Error) {
      setErrorMessage(err.message);
    } else {
      setErrorMessage(fallbackMessage);
    }
  };

  const handleGenerate = async () => {
    const trimmedTopic = topic.trim();
    if (!trimmedTopic || isBusy) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setErrorMessage(null);
    setCurrentAnalysis(null);
    setCurrentPrompt(null);
    setCurrentImage(null);
    setIsPlanning(true);
    scrollOutputIntoViewOnMobile();

    try {
      // Stage 1: Plan layout & synthesized prompt
      const planRes = await prepareInfographic({
        topic: trimmedTopic,
        mode,
        aspect,
        instructions: instructions.trim() || undefined,
        apiKey,
        signal: controller.signal,
      });

      setCurrentAnalysis(planRes.analysis);
      setCurrentPrompt(planRes.prompt);
      setIsPlanning(false);

      // Stage 2: Render image while showing live Stage 1 plan preview
      setIsRendering(true);
      const renderRes = await renderInfographic({
        prompt: planRes.prompt,
        mode,
        aspect,
        imageModel,
        apiKey,
        signal: controller.signal,
      });

      setCurrentImage(renderRes.image);
      setCurrentRenderModel(renderRes.model);

      const newItem = createHistoryItem({
        topic: trimmedTopic,
        mode,
        aspect,
        prompt: planRes.prompt,
        analysis: planRes.analysis,
        imageUrl: renderRes.image,
        model: renderRes.model,
      });
      setHistory((prev) => [newItem, ...prev]);
    } catch (err) {
      handleApiError(err, 'An unexpected error occurred while generating the infographic.');
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsPlanning(false);
      setIsRendering(false);
    }
  };

  const handleRefine = async (instruction: string) => {
    if (!currentImage || !currentPrompt || isBusy) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setErrorMessage(null);
    setIsRefining(true);

    try {
      const renderRes = await refineInfographic({
        prompt: currentPrompt,
        mode,
        aspect,
        imageModel,
        previousImageBase64: currentImage,
        editInstruction: instruction,
        apiKey,
        signal: controller.signal,
      });

      setCurrentImage(renderRes.image);
      setCurrentRenderModel(renderRes.model);

      const refinedItem = createHistoryItem({
        topic: topic.trim() || currentAnalysis?.title || 'Infographic',
        refinementNote: instruction,
        mode,
        aspect,
        prompt: currentPrompt,
        analysis: currentAnalysis || {},
        imageUrl: renderRes.image,
        model: renderRes.model,
      });
      setHistory((prev) => [refinedItem, ...prev]);
    } catch (err) {
      handleApiError(err, 'Failed to refine infographic.');
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsRefining(false);
    }
  };

  const handleSelectHistory = (item: HistoryItem) => {
    if (isBusy) return;
    setErrorMessage(null);
    setTopic(item.topic);
    setMode(item.mode);
    setAspect(item.aspect);
    setCurrentPrompt(item.prompt);
    setCurrentAnalysis(item.analysis);
    setCurrentImage(item.imageUrl);
    setCurrentRenderModel(item.model);
    scrollOutputIntoViewOnMobile();
  };

  const isGenerating = isPlanning || isRendering;

  return (
    <div className="app-container">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <Header apiKey={apiKey} onOpenKeyDialog={() => setIsKeyDialogOpen(true)} />

      <main id="main-content" className="main-content" tabIndex={-1}>
        {errorMessage && (
          <div className="alert-banner error" role="alert">
            <div>
              <div className="alert-title">
                <AlertCircle size={16} aria-hidden="true" />
                <span>Error</span>
              </div>
              <div className="alert-body">{errorMessage}</div>
            </div>
            {!apiKey && (
              <button
                type="button"
                className="alert-action-btn"
                onClick={() => setIsKeyDialogOpen(true)}
              >
                Add API key
              </button>
            )}
          </div>
        )}

        <div className="studio-grid">
          <div className="studio-input-col">
            <TopicInput
              topic={topic}
              setTopic={setTopic}
              mode={mode}
              setMode={setMode}
              aspect={aspect}
              setAspect={setAspect}
              imageModel={imageModel}
              setImageModel={setImageModel}
              instructions={instructions}
              setInstructions={setInstructions}
              onSubmit={handleGenerate}
              isLoading={isBusy}
            />
          </div>

          <div className="studio-output-col" ref={outputColRef}>
            {isGenerating && (
              <section className="panel-card progress-card" role="status" aria-live="polite">
                <div className="progress-header">
                  <div className="progress-heading-group">
                    <Loader2 size={18} className="icon-spin accent-icon" aria-hidden="true" />
                    <div>
                      <h2 className="progress-title">
                        {isPlanning ? 'Planning layout…' : 'Rendering infographic…'}
                      </h2>
                      <p className="progress-subtitle">
                        {isPlanning
                          ? 'Structuring sections, takeaways, and color palette.'
                          : 'Drawing typography, charts, and visual hierarchy.'}
                      </p>
                    </div>
                  </div>

                  <div className="progress-controls">
                    <span className="elapsed-badge">{elapsedSeconds}s</span>
                    <button type="button" className="btn-secondary" onClick={handleCancel}>
                      Cancel
                    </button>
                  </div>
                </div>

                <ol className="stage-list">
                  <li className={`stage-item ${isPlanning ? 'active' : 'complete'}`}>
                    <span className="stage-marker" aria-hidden="true">
                      {isPlanning ? '1' : <Check size={12} />}
                    </span>
                    <span>Stage 1: Plan layout &amp; prompt</span>
                  </li>
                  <li className={`stage-item ${isRendering ? 'active' : ''}`}>
                    <span className="stage-marker" aria-hidden="true">2</span>
                    <span>Stage 2: Render infographic</span>
                  </li>
                </ol>

                {isRendering && currentAnalysis && (
                  <div className="live-plan-preview">
                    <div className="live-plan-eyebrow">Stage 1 plan ready</div>
                    {currentAnalysis.title && (
                      <h3 className="analysis-title">{currentAnalysis.title}</h3>
                    )}
                    {currentAnalysis.subtitle && (
                      <p className="analysis-subtitle">{currentAnalysis.subtitle}</p>
                    )}
                    {(typeof currentAnalysis.dataPointsCount === 'number' ||
                      typeof currentAnalysis.sectionsCount === 'number') && (
                      <div className="analysis-stat-row">
                        {typeof currentAnalysis.dataPointsCount === 'number' && (
                          <div className="analysis-stat">
                            <span className="stat-val">{currentAnalysis.dataPointsCount}</span>
                            <span className="stat-label">Data points</span>
                          </div>
                        )}
                        {typeof currentAnalysis.sectionsCount === 'number' && (
                          <div className="analysis-stat">
                            <span className="stat-val">{currentAnalysis.sectionsCount}</span>
                            <span className="stat-label">Layout sections</span>
                          </div>
                        )}
                      </div>
                    )}
                    {Array.isArray(currentAnalysis.brandColors) &&
                      currentAnalysis.brandColors.length > 0 && (
                        <PaletteSwatches colors={currentAnalysis.brandColors} />
                      )}
                  </div>
                )}
              </section>
            )}

            {!isGenerating && currentImage && (
              <div className="output-stack">
                {isRefining && (
                  <div className="refining-banner" role="status" aria-live="polite">
                    <div className="refining-banner-text">
                      <Loader2 size={16} className="icon-spin accent-icon" aria-hidden="true" />
                      <span>Refining…</span>
                    </div>
                    <div className="progress-controls">
                      <span className="elapsed-badge">{elapsedSeconds}s</span>
                      <button type="button" className="btn-secondary" onClick={handleCancel}>
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                <ResultView
                  imageUrl={currentImage}
                  topic={topic}
                  mode={mode}
                  aspect={aspect}
                  model={currentRenderModel}
                />

                <RefineSection onRefine={handleRefine} isRefining={isRefining} />

                {currentAnalysis && currentPrompt && (
                  <details className="plan-disclosure">
                    <summary className="plan-disclosure-summary">
                      <span>Plan &amp; prompt</span>
                      <ChevronDown size={16} className="options-chevron" aria-hidden="true" />
                    </summary>
                    <div className="plan-disclosure-body">
                      <ResearchPlanView analysis={currentAnalysis} prompt={currentPrompt} />
                    </div>
                  </details>
                )}
              </div>
            )}

            {!isGenerating && !currentImage && (
              <section className="panel-card empty-state-card" aria-label="Studio output">
                <h2 className="empty-state-title">Pick a starter or paste notes, then generate.</h2>
                <p className="empty-state-lead">
                  The two-stage agent turns raw text or a topic into a structured infographic you can refine without starting over.
                </p>
                <ol className="empty-state-beats">
                  <li className="empty-state-beat">
                    <span className="empty-state-num">1.</span>
                    <span>Structured layout plan with title, section count, and hex color palette</span>
                  </li>
                  <li className="empty-state-beat">
                    <span className="empty-state-num">2.</span>
                    <span>High-density PNG rendered at your chosen aspect ratio</span>
                  </li>
                  <li className="empty-state-beat">
                    <span className="empty-state-num">3.</span>
                    <span>Iterative visual edits layered on top of the current result</span>
                  </li>
                </ol>
              </section>
            )}
          </div>

          {history.length > 0 && (
            <section className="studio-history-col panel-card" aria-labelledby="history-heading">
              <h2 id="history-heading" className="panel-title panel-title-sm">
                <History size={15} aria-hidden="true" />
                <span>Session history ({history.length})</span>
              </h2>
              <div className="history-list">
                {history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="mode-btn history-item-btn"
                    onClick={() => handleSelectHistory(item)}
                    disabled={isBusy}
                  >
                    <span className="mode-name">{formatTruncatedText(item.topic, 48)}</span>
                    {item.refinementNote && (
                      <span className="history-note">
                        Refined: {formatTruncatedText(item.refinementNote, 48)}
                      </span>
                    )}
                    <span className="mode-desc">
                      {new Date(item.timestamp).toLocaleTimeString()} · {getModeLabel(item.mode)} · {item.aspect}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      <div className="mobile-generate-bar">
        {isBusy ? (
          <>
            <button type="button" className="btn-primary" disabled>
              <Loader2 size={16} className="icon-spin" aria-hidden="true" />
              <span>{isRefining ? 'Refining…' : 'Generating…'}</span>
            </button>
            <button type="button" className="btn-secondary" onClick={handleCancel}>
              Cancel
            </button>
          </>
        ) : (
          <button
            type="button"
            className="btn-primary"
            onClick={handleGenerate}
            disabled={!topic.trim()}
          >
            <Wand2 size={16} aria-hidden="true" />
            <span>Generate</span>
          </button>
        )}
      </div>

      <GeminiKeyDialog
        open={isKeyDialogOpen}
        onClose={() => setIsKeyDialogOpen(false)}
        apiKey={apiKey}
        onSaveKey={setApiKey}
      />
    </div>
  );
};
