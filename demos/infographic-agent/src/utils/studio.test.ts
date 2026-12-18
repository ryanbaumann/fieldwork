import { describe, it, expect } from 'vitest';
import {
  createHistoryItem,
  formatTruncatedText,
  getModeLabel,
  getModelLabel,
  isAbortError,
  isRateLimitOrQuotaError,
} from './studio.ts';
import { GeminiApiError, RateLimitError } from '../services/api.ts';

describe('studio utilities', () => {
  it('stores refinementNote separately without mutating topic across multiple refinements', () => {
    const first = createHistoryItem({
      id: 'info-1',
      timestamp: 1000,
      topic: 'Core Web Vitals checklist',
      mode: 'data-story',
      aspect: '16:9',
      prompt: 'prompt text',
      analysis: { title: 'CWV' },
      imageUrl: 'data:image/png;base64,abc',
      model: 'gemini-3.1-flash-lite-image',
    });

    const refinedOnce = createHistoryItem({
      id: 'info-2',
      timestamp: 2000,
      topic: first.topic,
      refinementNote: 'Bolder headlines',
      mode: first.mode,
      aspect: first.aspect,
      prompt: first.prompt,
      analysis: first.analysis,
      imageUrl: 'data:image/png;base64,def',
      model: first.model,
    });

    const refinedTwice = createHistoryItem({
      id: 'info-3',
      timestamp: 3000,
      topic: refinedOnce.topic,
      refinementNote: 'Lighter background',
      mode: refinedOnce.mode,
      aspect: refinedOnce.aspect,
      prompt: refinedOnce.prompt,
      analysis: refinedOnce.analysis,
      imageUrl: 'data:image/png;base64,ghi',
      model: refinedOnce.model,
    });

    expect(refinedOnce.topic).toBe('Core Web Vitals checklist');
    expect(refinedOnce.refinementNote).toBe('Bolder headlines');
    expect(refinedTwice.topic).toBe('Core Web Vitals checklist');
    expect(refinedTwice.refinementNote).toBe('Lighter background');
    expect(refinedTwice.topic).not.toContain('Refined:');
  });

  it('truncates text only when length exceeds maxLength', () => {
    expect(formatTruncatedText('Short topic', 48)).toBe('Short topic');
    expect(formatTruncatedText('A'.repeat(48), 48)).toBe('A'.repeat(48));
    expect(formatTruncatedText('A'.repeat(49), 48)).toBe(`${'A'.repeat(48)}…`);
  });

  it('formats concise mode and model display labels', () => {
    expect(getModeLabel('data-story')).toBe('Data story');
    expect(getModeLabel('technical-deep-dive')).toBe('Technical');
    expect(getModelLabel('gemini-3.1-flash-lite-image')).toBe('Fast');
    expect(getModelLabel('gemini-nano-banana-2.1')).toBe('Studio');
    expect(getModelLabel('custom-model')).toBe('custom-model');
  });

  it('identifies AbortError and rate-limit/quota errors accurately', () => {
    const abortErr = new DOMException('Aborted', 'AbortError');
    expect(isAbortError(abortErr)).toBe(true);
    expect(isAbortError(new Error('Network error'))).toBe(false);

    expect(isRateLimitOrQuotaError(new RateLimitError('Limit reached'))).toBe(true);
    expect(isRateLimitOrQuotaError(new GeminiApiError('Unavailable', 503, 'FREE_TIER_UNAVAILABLE'))).toBe(true);
    expect(isRateLimitOrQuotaError(new GeminiApiError('Bad request', 400, 'INVALID_INPUT'))).toBe(false);
  });
});
