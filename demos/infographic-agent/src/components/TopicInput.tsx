import React from 'react';
import { VisualMode, AspectRatio, ImageModelOption } from '../types.ts';
import { getModelLabel } from '../utils/studio.ts';
import { Wand2, Layers, Sliders, Image as ImageIcon, ChevronDown } from 'lucide-react';

interface TopicInputProps {
  topic: string;
  setTopic: (val: string) => void;
  mode: VisualMode;
  setMode: (val: VisualMode) => void;
  aspect: AspectRatio;
  setAspect: (val: AspectRatio) => void;
  imageModel: ImageModelOption;
  setImageModel: (val: ImageModelOption) => void;
  instructions: string;
  setInstructions: (val: string) => void;
  onSubmit: () => void;
  isLoading: boolean;
}

const MODES_LIST: Array<{ id: VisualMode; label: string; desc: string }> = [
  { id: 'data-story', label: 'Data story', desc: 'Stats, charts, and trends' },
  { id: 'executive-summary', label: 'Executive', desc: 'Minimal strategic takeaways' },
  { id: 'technical-deep-dive', label: 'Technical', desc: 'Architecture and system flow' },
  { id: 'classroom', label: 'Classroom', desc: 'Step-by-step analogies' },
  { id: 'quick-slide', label: 'Quick slide', desc: 'High-impact presentation' },
  { id: 'brandkit', label: 'Brand kit', desc: 'Swatches and type board' },
  { id: 'blog-post', label: 'Editorial hero', desc: 'Headline and focal visual' },
  { id: 'portfolio-showcase', label: 'Case study', desc: 'Milestones and grid' },
];

const ASPECT_LIST: AspectRatio[] = ['16:9', '1:1', '9:16', '3:4', '4:3', '1:4', '16:10', '21:9'];

const STARTERS: Array<{ label: string; prompt: string }> = [
  {
    label: 'Renewables 2024–2030',
    prompt: 'Global renewable energy transition trends 2024 to 2030 with key solar and wind growth metrics',
  },
  {
    label: 'Multi-agent patterns',
    prompt: 'Multi-agent AI orchestration architecture comparing Centralized vs Choreographed patterns',
  },
  {
    label: 'Core Web Vitals',
    prompt: 'Core Web Vitals checklist: LCP, INP, and CLS optimization best practices for frontend engineers',
  },
  {
    label: 'Postgres vs BigQuery',
    prompt: 'PostgreSQL vs BigQuery for analytical query workloads: throughput, cost, and index tradeoffs',
  },
];

export const TopicInput: React.FC<TopicInputProps> = ({
  topic,
  setTopic,
  mode,
  setMode,
  aspect,
  setAspect,
  imageModel,
  setImageModel,
  instructions,
  setInstructions,
  onSubmit,
  isLoading,
}) => {
  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && topic.trim() && !isLoading) {
      e.preventDefault();
      onSubmit();
    }
  };

  return (
    <section className="panel-card" aria-label="Infographic configuration">
      <div className="form-group">
        <label className="form-label" htmlFor="topic-input">Topic or notes</label>
        <textarea
          id="topic-input"
          className="form-textarea"
          placeholder="Paste notes, metrics, or a topic to visualize..."
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          onKeyDown={handleTextareaKeyDown}
          disabled={isLoading}
        />
        <div className="starters-row" role="group" aria-labelledby="starters-label">
          <span id="starters-label" className="starters-label">Starters:</span>
          {STARTERS.map((starter) => (
            <button
              key={starter.label}
              type="button"
              className="starter-chip"
              onClick={() => setTopic(starter.prompt)}
              disabled={isLoading}
              title={starter.prompt}
            >
              {starter.label}
            </button>
          ))}
        </div>
      </div>

      <div className="form-group">
        <span id="mode-label" className="form-label">
          <Layers size={14} aria-hidden="true" />
          <span>Visual mode</span>
        </span>
        <div className="mode-grid" role="group" aria-labelledby="mode-label">
          {MODES_LIST.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`mode-btn ${mode === m.id ? 'active' : ''}`}
              aria-pressed={mode === m.id}
              onClick={() => setMode(m.id)}
              disabled={isLoading}
            >
              <span className="mode-name">{m.label}</span>
              <span className="mode-desc">{m.desc}</span>
            </button>
          ))}
        </div>
      </div>

      <details className="options-disclosure">
        <summary className="options-summary">
          <span>Options</span>
          <span className="options-summary-right">
            <span>{aspect} · {getModelLabel(imageModel)}</span>
            <ChevronDown size={15} className="options-chevron" aria-hidden="true" />
          </span>
        </summary>

        <div className="options-body">
          <div className="form-group">
            <span id="aspect-label" className="form-label">Aspect ratio</span>
            <div className="aspect-row" role="group" aria-labelledby="aspect-label">
              {ASPECT_LIST.map((ar) => (
                <button
                  key={ar}
                  type="button"
                  className={`aspect-btn ${aspect === ar ? 'active' : ''}`}
                  aria-pressed={aspect === ar}
                  onClick={() => setAspect(ar)}
                  disabled={isLoading}
                >
                  {ar}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <span id="image-model-label" className="form-label">
              <ImageIcon size={14} aria-hidden="true" />
              <span>Image model</span>
            </span>
            <div className="model-grid" role="group" aria-labelledby="image-model-label">
              <button
                type="button"
                className={`mode-btn ${imageModel === 'gemini-3.1-flash-lite-image' ? 'active' : ''}`}
                aria-pressed={imageModel === 'gemini-3.1-flash-lite-image'}
                onClick={() => setImageModel('gemini-3.1-flash-lite-image')}
                disabled={isLoading}
              >
                <span className="mode-name">Fast</span>
                <span className="mode-desc">Quick default</span>
              </button>
              <button
                type="button"
                className={`mode-btn ${imageModel === 'gemini-nano-banana-2.1' ? 'active' : ''}`}
                aria-pressed={imageModel === 'gemini-nano-banana-2.1'}
                onClick={() => setImageModel('gemini-nano-banana-2.1')}
                disabled={isLoading}
              >
                <span className="mode-name">Studio</span>
                <span className="mode-desc">Higher detail</span>
              </button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="instructions-input">
              <Sliders size={14} aria-hidden="true" />
              <span>Custom instructions (optional)</span>
            </label>
            <input
              id="instructions-input"
              type="text"
              className="form-input"
              placeholder="e.g. Dark slate background, emerald accents, 3 key stats"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              disabled={isLoading}
            />
          </div>
        </div>
      </details>

      <div className="desktop-generate-wrap">
        <button
          type="button"
          className="btn-primary"
          onClick={onSubmit}
          disabled={isLoading || !topic.trim()}
        >
          <Wand2 size={16} aria-hidden="true" />
          <span>{isLoading ? 'Generating…' : 'Generate'}</span>
        </button>
      </div>
    </section>
  );
};
