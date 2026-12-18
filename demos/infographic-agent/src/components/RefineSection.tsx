import React, { useState } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';

interface RefineSectionProps {
  onRefine: (instruction: string) => void;
  isRefining: boolean;
}

const REFINE_PRESETS = [
  'Bolder headlines',
  'Lighter background',
  'Clearer dividers',
  'Simpler layout',
];

export const RefineSection: React.FC<RefineSectionProps> = ({ onRefine, isRefining }) => {
  const [instruction, setInstruction] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!instruction.trim() || isRefining) return;
    onRefine(instruction.trim());
    setInstruction('');
  };

  return (
    <section className="panel-card" aria-labelledby="refine-heading">
      <h2 id="refine-heading" className="panel-title">
        <Sparkles size={16} className="accent-icon" aria-hidden="true" />
        <span>Refine</span>
      </h2>

      <p className="section-desc">
        Request targeted visual or layout adjustments while keeping the existing structure.
      </p>

      <div className="starters-row refine-chips" role="group" aria-label="Quick refinement presets">
        {REFINE_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            className="starter-chip"
            onClick={() => setInstruction(preset)}
            disabled={isRefining}
          >
            {preset}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="refine-form">
        <div className="refine-input-wrap">
          <label htmlFor="refine-input" className="sr-only">
            Refinement instruction
          </label>
          <input
            id="refine-input"
            type="text"
            className="form-input"
            placeholder="Describe edits (e.g. larger chart labels, higher contrast)..."
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            disabled={isRefining}
          />
        </div>
        <button
          type="submit"
          className="btn-primary btn-primary-compact"
          disabled={isRefining || !instruction.trim()}
        >
          <RefreshCw
            size={14}
            className={isRefining ? 'icon-spin' : undefined}
            aria-hidden="true"
          />
          <span>{isRefining ? 'Refining…' : 'Apply edit'}</span>
        </button>
      </form>
    </section>
  );
};
