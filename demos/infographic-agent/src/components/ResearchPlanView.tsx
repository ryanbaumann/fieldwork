import React, { useState, useEffect, useRef } from 'react';
import { InfographicAnalysis } from '../types.ts';
import { Copy, Check, Palette } from 'lucide-react';

interface PaletteSwatchesProps {
  colors: string[];
}

export const PaletteSwatches: React.FC<PaletteSwatchesProps> = ({ colors }) => {
  if (!Array.isArray(colors) || colors.length === 0) return null;

  return (
    <div className="palette-section">
      <div className="palette-heading">
        <Palette size={13} aria-hidden="true" />
        <span>Color palette</span>
      </div>
      <div className="palette-swatches">
        {colors.map((color, idx) => (
          <div key={`${color}-${idx}`} className="palette-swatch-item">
            <span
              className="palette-swatch"
              style={{ backgroundColor: color }}
              aria-hidden="true"
            />
            <span className="palette-hex">{color}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

interface ResearchPlanViewProps {
  analysis: InfographicAnalysis;
  prompt: string;
}

export const ResearchPlanView: React.FC<ResearchPlanViewProps> = ({ analysis, prompt }) => {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const handleCopyPrompt = async () => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
    }

    try {
      await navigator.clipboard.writeText(prompt);
      setCopyState('copied');
      timeoutRef.current = window.setTimeout(() => {
        setCopyState('idle');
        timeoutRef.current = null;
      }, 2000);
    } catch {
      setCopyState('error');
      timeoutRef.current = window.setTimeout(() => {
        setCopyState('idle');
        timeoutRef.current = null;
      }, 3000);
    }
  };

  return (
    <div className="analysis-box">
      {analysis.title && <h3 className="analysis-title">{analysis.title}</h3>}
      {analysis.subtitle && <p className="analysis-subtitle">{analysis.subtitle}</p>}

      {(typeof analysis.dataPointsCount === 'number' || typeof analysis.sectionsCount === 'number') && (
        <div className="analysis-stat-row">
          {typeof analysis.dataPointsCount === 'number' && (
            <div className="analysis-stat">
              <span className="stat-val">{analysis.dataPointsCount}</span>
              <span className="stat-label">Data points</span>
            </div>
          )}
          {typeof analysis.sectionsCount === 'number' && (
            <div className="analysis-stat">
              <span className="stat-val">{analysis.sectionsCount}</span>
              <span className="stat-label">Layout sections</span>
            </div>
          )}
        </div>
      )}

      {Array.isArray(analysis.brandColors) && analysis.brandColors.length > 0 && (
        <PaletteSwatches colors={analysis.brandColors} />
      )}

      {analysis.sourceAttribution && (
        <p className="analysis-source">Source: {analysis.sourceAttribution}</p>
      )}

      <div className="prompt-section">
        <div className="prompt-header">
          <span className="prompt-label">Synthesized image prompt</span>
          <button
            type="button"
            className={`copy-prompt-btn ${copyState === 'copied' ? 'copied' : ''}`}
            onClick={handleCopyPrompt}
          >
            {copyState === 'copied' ? (
              <Check size={13} aria-hidden="true" />
            ) : (
              <Copy size={13} aria-hidden="true" />
            )}
            <span>{copyState === 'copied' ? 'Copied' : 'Copy prompt'}</span>
          </button>
        </div>

        <span className="sr-only" role="status" aria-live="polite">
          {copyState === 'copied'
            ? 'Prompt copied to clipboard.'
            : copyState === 'error'
              ? 'Could not copy prompt to clipboard.'
              : ''}
        </span>

        {copyState === 'error' && (
          <p className="copy-status-text">Clipboard access unavailable. Select and copy manually below.</p>
        )}

        <div className="prompt-preview">{prompt}</div>
      </div>
    </div>
  );
};
