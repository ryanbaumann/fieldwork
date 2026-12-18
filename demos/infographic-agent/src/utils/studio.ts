import { AspectRatio, HistoryItem, InfographicAnalysis, VisualMode } from '../types.ts';
import { GeminiApiError, RateLimitError } from '../services/api.ts';

const MODE_LABELS: Record<VisualMode, string> = {
  'data-story': 'Data story',
  'executive-summary': 'Executive',
  'technical-deep-dive': 'Technical',
  classroom: 'Classroom',
  'quick-slide': 'Quick slide',
  brandkit: 'Brand kit',
  'blog-post': 'Editorial hero',
  'portfolio-showcase': 'Case study',
  custom: 'Custom',
};

const MODEL_LABELS: Record<string, string> = {
  'gemini-3.1-flash-lite-image': 'Fast',
  'gemini-nano-banana-2.1': 'Studio',
};

export function getModeLabel(mode: VisualMode): string {
  return MODE_LABELS[mode] ?? mode;
}

export function getModelLabel(model: string): string {
  return MODEL_LABELS[model] ?? model;
}

export function formatTruncatedText(text: string, maxLength = 48): string {
  const normalized = text.trim();
  if (normalized.length <= maxLength) {
    return normalized;
  }
  return `${normalized.slice(0, maxLength)}…`;
}

export function createHistoryItem(params: {
  id?: string;
  timestamp?: number;
  topic: string;
  refinementNote?: string;
  mode: VisualMode;
  aspect: AspectRatio;
  prompt: string;
  analysis: InfographicAnalysis;
  imageUrl: string;
  model: string;
}): HistoryItem {
  const timestamp = params.timestamp ?? Date.now();
  return {
    id: params.id ?? `info-${timestamp}`,
    timestamp,
    topic: params.topic.trim(),
    ...(params.refinementNote ? { refinementNote: params.refinementNote.trim() } : {}),
    mode: params.mode,
    aspect: params.aspect,
    prompt: params.prompt,
    analysis: params.analysis,
    imageUrl: params.imageUrl,
    model: params.model,
  };
}

export function isAbortError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  return 'name' in err && (err as { name?: unknown }).name === 'AbortError';
}

export function isRateLimitOrQuotaError(err: unknown): boolean {
  if (err instanceof RateLimitError) return true;
  if (err instanceof GeminiApiError) {
    return (
      err.statusCode === 429 ||
      err.statusCode === 503 ||
      err.code === 'FREE_TIER_UNAVAILABLE' ||
      err.code === 'FREE_TIER_EXHAUSTED' ||
      err.code === 'RATE_LIMITED' ||
      err.code === 'GEMINI_QUOTA_EXHAUSTED'
    );
  }
  return false;
}
