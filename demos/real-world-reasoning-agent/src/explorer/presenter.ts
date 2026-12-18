import type { A2uiMessage, ComponentNode } from '@/genui/protocol';
import { ATLAS_CATALOG_ID } from '@/genui/protocol';
import { MAX_SHORTLIST_PLACES, isValidPlaceId, normalizePlaceId } from '@/lib/mapsUrl';
import { buildExplorerFallbackAnswer } from './answer';
import type { ExplorerAttribution, ExplorerCandidate, ExplorerTravelMode, ExplorerView } from './contracts';

const TERMINAL = new Set<ExplorerView['stage']>([
  'ready', 'partial', 'empty', 'needs-clarification', 'failed', 'cancelled',
]);

function modeNoun(travelMode: ExplorerTravelMode): string {
  return travelMode === 'DRIVE' ? 'drive' : 'walk';
}

function travelTag(candidate: ExplorerCandidate, travelMode: ExplorerTravelMode, maxTravelMinutes: number): string {
  const mode = modeNoun(travelMode);
  if (candidate.routeStatus === 'pending') return `Checking ${mode} time`;
  if (!candidate.route) return 'Route unavailable';
  const mins = Math.max(1, Math.round(candidate.route.durationSeconds / 60));
  if (candidate.eligible) return `${mins} min ${mode}`;
  return `${mins} min ${mode} (over ${maxTravelMinutes} min)`;
}

function candidateClaimText(candidate: ExplorerCandidate, view: ExplorerView): string {
  const tag = travelTag(candidate, view.travelMode, view.maxTravelMinutes);
  const prefix = candidate.id === view.winnerId
    ? 'Top pick · '
    : candidate.rank
      ? `#${candidate.rank} · `
      : '';
  return `${prefix}${candidate.label} · ${tag}`;
}

function jacketInference(view: ExplorerView): string | undefined {
  if (!view.weather) return undefined;
  const celsius = view.weather.temperature.unit === 'FAHRENHEIT'
    ? (view.weather.temperature.degrees - 32) * 5 / 9
    : view.weather.temperature.degrees;
  const wet = (view.weather.precipitationProbability ?? 0) >= 40;
  if (wet) return 'Bring a rain layer.';
  if (celsius <= 15) return 'A light jacket may be useful.';
  return 'A jacket is probably unnecessary based on temperature alone.';
}

function sameSource(a: ExplorerAttribution, b: ExplorerAttribution): boolean {
  return a.title === b.title && a.url === b.url;
}

function liveSource(
  id: string,
  attribution: ExplorerAttribution,
  placeUrl?: string,
): ComponentNode {
  return {
    id,
    component: 'GroundingAttribution',
    title: attribution.title,
    url: attribution.url,
    ...(placeUrl ? { placeUrl } : {}),
    provider: 'Google Maps',
  };
}

export function buildExplorerSurface(view: ExplorerView, create: boolean): A2uiMessage[] {
  const children: string[] = [];
  const components: ComponentNode[] = [];
  const isTerminal = TERMINAL.has(view.stage);

  if (view.dataMode === 'sample') {
    children.push('sample-disclosure');
    components.push({
      id: 'sample-disclosure',
      component: 'Text',
      variant: 'caption',
      text: 'Demo fixture · fictional places and conditions',
    });
  }

  if (!isTerminal) {
    children.push('explorer-progress');
    components.push({
      id: 'explorer-progress',
      component: 'ProgressStatus',
      state: 'running',
      label: view.narrative,
    });
  } else if (!view.candidates.length) {
    children.push('explorer-empty');
    components.push({
      id: 'explorer-empty',
      component: 'Text',
      variant: 'body',
      text: view.recommendation ?? view.narrative,
    });
  } else {
    // Show the concise recommendation FIRST, above candidate places.
    const recommendation = view.recommendation ?? buildExplorerFallbackAnswer(view);
    if (recommendation) {
      children.push('explorer-recommendation');
      components.push({
        id: 'explorer-recommendation',
        component: 'Text',
        variant: 'body',
        text: recommendation,
      });
    }
  }

  // Flatten card-in-card nesting: render each candidate column directly in root
  // instead of wrapping PlaceCard in an extra Card border.
  for (const [index, candidate] of view.candidates.entries()) {
    const columnId = `candidate-${index}-column`;
    const placeCardId = `candidate-${index}-place`;
    const claimId = `candidate-${index}-claim`;
    const cardChildren = [placeCardId, claimId];
    children.push(columnId);
    components.push(
      { id: columnId, component: 'Column', align: 'stretch', children: cardChildren, gap: 6 },
      { id: placeCardId, component: 'PlaceCard', placeId: candidate.id, title: candidate.label },
      {
        id: claimId,
        component: 'Text',
        variant: candidate.id === view.winnerId ? 'h5' : 'body',
        text: candidateClaimText(candidate, view),
      },
    );

    if (view.dataMode === 'live') {
      const placeSourceId = `candidate-${index}-source`;
      cardChildren.push(placeSourceId);
      components.push(liveSource(placeSourceId, candidate.attribution, candidate.placeUrl));
      if (candidate.route && !sameSource(candidate.attribution, candidate.route.attribution)) {
        const routeSourceId = `candidate-${index}-route-source`;
        cardChildren.push(routeSourceId);
        components.push(liveSource(routeSourceId, candidate.route.attribution));
      }
    }
  }

  if (view.weather) {
    const weatherChildren = ['weather-claim'];
    children.push('weather-card');
    const symbol = view.weather.temperature.unit === 'FAHRENHEIT' ? '°F' : '°C';
    const precip = view.weather.precipitationProbability == null ? '' : ` · ${view.weather.precipitationProbability}% precipitation`;
    components.push(
      { id: 'weather-card', component: 'Card', child: 'weather-column' },
      { id: 'weather-column', component: 'Column', align: 'stretch', children: weatherChildren, gap: 5 },
      { id: 'weather-claim', component: 'Text', variant: 'body', text: `${view.weather.condition} · ${Math.round(view.weather.temperature.degrees)}${symbol}${precip}` },
    );
    if (view.dataMode === 'live') {
      weatherChildren.push('weather-source');
      components.push(liveSource('weather-source', view.weather.attribution));
    }
    const inference = jacketInference(view);
    if (inference) {
      weatherChildren.push('weather-inference');
      components.push({ id: 'weather-inference', component: 'Text', variant: 'caption', text: inference });
    }
  }

  if (view.limitations.length) {
    children.push('explorer-limitations');
    components.push({ id: 'explorer-limitations', component: 'Text', variant: 'caption', text: view.limitations.join(' ') });
  }

  const shortlistPlaceIds =
    view.dataMode === 'live'
      ? Array.from(
          new Set(
            view.candidates
              .map((candidate) => normalizePlaceId(candidate.id))
              .filter((id) => isValidPlaceId(id)),
          ),
        ).slice(0, MAX_SHORTLIST_PLACES)
      : [];

  if (view.winnerId || shortlistPlaceIds.length >= 2) {
    const nextMode = view.travelMode === 'WALK' ? 'DRIVE' : 'WALK';
    const winner = view.winnerId
      ? view.candidates.find((candidate) => candidate.id === view.winnerId)
      : undefined;
    children.push('next-actions');
    components.push({
      id: 'next-actions',
      component: 'NextActions',
      label: 'What next',
      actions: [
        ...(view.winnerId
          ? [
              {
                label: nextMode === 'DRIVE' ? 'Compare driving' : 'Compare walking',
                emphasis: 'primary',
                action: { event: { name: 'explorer_change_travel_mode', context: { travelMode: nextMode } } },
              },
            ]
          : []),
        ...(winner?.placeUrl
          ? [
              {
                label: 'Open in Google Maps',
                action: { event: { name: 'open_url', context: { url: winner.placeUrl } } },
              },
            ]
          : []),
        ...(shortlistPlaceIds.length >= 2
          ? [
              {
                label: `Open as Maps List (${shortlistPlaceIds.length}) ↗`,
                action: { event: { name: 'open_maps_shortlist', context: { placeIds: shortlistPlaceIds } } },
              },
            ]
          : []),
      ],
    });
  }

  components.unshift({ id: 'root', component: 'Column', align: 'stretch', children, gap: 10 });
  return [
    ...(create ? [{ version: 'v0.9', createSurface: { surfaceId: view.surfaceId, catalogId: ATLAS_CATALOG_ID } } as const] : []),
    { version: 'v0.9', updateComponents: { surfaceId: view.surfaceId, components } },
    { version: 'v0.9', updateDataModel: { surfaceId: view.surfaceId, path: '/revision', value: view.revision } },
  ];
}
