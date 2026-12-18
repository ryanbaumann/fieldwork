import type { ExplorerRun } from './contracts';

let currentRun: ExplorerRun | undefined;
let currentRecommendation: string | undefined;

export function setExplorerContext(run: ExplorerRun | undefined, recommendation?: string): void {
  currentRun = run;
  currentRecommendation = recommendation;
}

export function clearExplorerContext(): void {
  currentRun = undefined;
  currentRecommendation = undefined;
}

export function getActiveExplorerRun(): ExplorerRun | undefined {
  return currentRun;
}

/**
 * Application-owned context envelope describing the most recent Explorer run so
 * follow-up turns in CopilotEngine know the query, constraints, and shortlist.
 */
export function explorerPromptContext(): string {
  if (!currentRun) return '';
  const { view } = currentRun;
  if (!view.query && !view.candidates.length) return '';

  const winner = view.candidates.find((candidate) => candidate.id === view.winnerId);
  const modeNoun = view.travelMode === 'DRIVE' ? 'drive' : 'walk';
  const shortlist = view.candidates.map((candidate, index) => {
    const mins = candidate.route
      ? `${Math.max(1, Math.round(candidate.route.durationSeconds / 60))} min ${modeNoun}`
      : 'route unverified';
    const status = candidate.eligible
      ? 'within limit'
      : candidate.routeStatus === 'verified'
        ? 'over limit'
        : 'unverified';
    const rankLabel = candidate.rank ? `#${candidate.rank}` : `#${index + 1}`;
    return `${rankLabel} ${candidate.label} (placeId=${candidate.id}, ${mins}, ${status})`;
  });

  return [
    '--- Active explorer shortlist (application-owned state) ---',
    `Mode: ${view.dataMode === 'sample' ? 'DEMO fixtures (fictional places, never claim live observations)' : 'LIVE Google Maps data'}`,
    `Original query: ${view.query}`,
    `Constraints: ${view.travelMode} within ${view.maxTravelMinutes} minutes`,
    ...(winner ? [`Top recommendation: ${winner.label} (placeId=${winner.id})`] : []),
    ...(currentRecommendation ? [`Summary shown to user: ${currentRecommendation}`] : []),
    `Shortlist candidates: ${shortlist.length ? shortlist.join('; ') : 'none'}`,
    ...(view.weather
      ? [
          `Weather at top pick: ${view.weather.condition}, ${Math.round(view.weather.temperature.degrees)} ${view.weather.temperature.unit}`,
        ]
      : []),
    'Use this shortlist and these constraints directly when answering follow-up questions about these places.',
  ].join('\n');
}
