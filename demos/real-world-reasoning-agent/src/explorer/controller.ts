import { uid } from '@/lib/id';
import { CITIES } from '@/lib/cities';
import { atlas } from '@/state/store';
import { genui } from '@/genui/store';
import { applyAtlasEffects } from '@/capabilities/atlasAdapter';
import { mapsGroundingProvider } from '@/services/mapsGrounding';
import { routesProvider } from '@/services/routes';
import { createFixtureWorld } from '@/world/fixtures';
import { createExplorerFixture } from './fixtures';
import { buildExplorerSurface } from './presenter';
import { buildExplorerFallbackAnswer, generateExplorerAnswer } from './answer';
import { classifyExplorerIntent, parseTravelMinutes } from './intent';
import { rerunExplorerRoutes, runExplorer } from './runtime';
import { clearExplorerContext, setExplorerContext } from './context';
import type {
  ExplorerDependencies,
  ExplorerRun,
  ExplorerRunInput,
  ExplorerTravelMode,
  ExplorerUpdate,
  ExplorerView,
} from './contracts';

let generation = 0;
let activeAbort: AbortController | undefined;
let activeRun: ExplorerRun | undefined;
let activeInput: ExplorerRunInput | undefined;
let activeDependencies: ExplorerDependencies | undefined;

const ANSWER_TIMEOUT_MS = 12_000;

/** GenUI scope owned by the explorer runtime. */
const EXPLORER_SCOPE = 'explorer';

function clampChip(text: string, max = 64): string {
  const clean = text.trim().replace(/\s+/g, ' ');
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

/**
 * Explorer-native follow-up suggestions grounded directly in the shortlist and
 * constraints, avoiding unrelated Concierge defaults (such as postcard/itinerary).
 */
export function buildExplorerFollowups(view: ExplorerView): string[] {
  if (view.stage === 'empty' || view.stage === 'needs-clarification' || view.stage === 'failed' || view.stage === 'cancelled') {
    return [];
  }
  const winner = view.candidates.find((candidate) => candidate.id === view.winnerId);
  const runnerUp = view.candidates.find((candidate) => candidate.id !== view.winnerId && candidate.eligible)
    ?? view.candidates.find((candidate) => candidate.id !== view.winnerId);
  const suggestions: string[] = [];

  if (winner) {
    suggestions.push(clampChip(`Tell me more about ${winner.label}`));
    if (runnerUp) {
      suggestions.push(clampChip(`Compare ${winner.label} and ${runnerUp.label}`));
    }
    if (!view.currentWeatherRequested) {
      suggestions.push(clampChip(`Check the weather near ${winner.label}`));
    } else {
      suggestions.push('Show more nearby options');
    }
  } else if (view.candidates.length > 0) {
    const expanded = Math.min(30, view.maxTravelMinutes + 10);
    const mode = view.travelMode === 'DRIVE' ? 'drive' : 'walk';
    suggestions.push(clampChip(`Expand the ${mode} limit to ${expanded} minutes`));
    suggestions.push(clampChip(`Tell me about ${view.candidates[0].label}`));
  }

  return suggestions.slice(0, 3);
}

async function boundedExplorerAnswer(view: ExplorerRun['view'], signal: AbortSignal): Promise<string> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = globalThis.setTimeout(abort, ANSWER_TIMEOUT_MS);
  signal.addEventListener('abort', abort, { once: true });
  try {
    return await generateExplorerAnswer(view, controller.signal);
  } finally {
    globalThis.clearTimeout(timer);
    signal.removeEventListener('abort', abort);
  }
}

function demoDisplayRoutes(): ExplorerDependencies['displayRoutes'] {
  const fixture = createFixtureWorld({
    route: {
      path: [{ lat: 37.7955, lng: -122.3937 }, { lat: 37.797, lng: -122.395 }],
      distanceMeters: 675,
      durationSeconds: 540,
    },
  }).routes;
  return {
    async computeRoute(request, context) {
      const outcome = await fixture.computeRoute(request, context);
      if ((outcome.status !== 'success' && outcome.status !== 'partial')
        || typeof request.origin === 'string' || typeof request.destination === 'string') return outcome;
      return { ...outcome, value: { ...outcome.value, path: [request.origin, request.destination] } };
    },
    computeMatrix: (request, context) => fixture.computeMatrix(request, context),
  };
}

function present(runGeneration: number, update: ExplorerUpdate): void {
  if (runGeneration !== generation || activeAbort?.signal.aborted) return;
  const existing = genui().getSurface(update.view.surfaceId);
  const result = genui().applyMessages(EXPLORER_SCOPE, buildExplorerSurface(update.view, !existing));
  if (result.errors.length) {
    atlas().pushToast('bad', 'The explorer surface could not be updated.');
    return;
  }
  if (!existing) {
    atlas().addMsg({ id: uid('surface'), role: 'surface', surfaceId: update.view.surfaceId, ts: Date.now() });
  }
  applyAtlasEffects(update.effects);
}

async function finalizeExplorerRun(
  runGeneration: number,
  run: ExplorerRun,
  signal: AbortSignal,
): Promise<void> {
  if (runGeneration !== generation || signal.aborted) return;
  const fallback = buildExplorerFallbackAnswer(run.view);
  const viewWithFallback: ExplorerView = {
    ...run.view,
    revision: run.view.revision + 1,
    recommendation: fallback,
  };
  const nextRun: ExplorerRun = { ...run, view: viewWithFallback };
  activeRun = nextRun;
  setExplorerContext(nextRun, fallback);
  present(runGeneration, { view: viewWithFallback, effects: [] });

  const followups = buildExplorerFollowups(viewWithFallback);
  atlas().setFollowups(followups);

  if (run.view.dataMode !== 'sample' && run.view.winnerId) {
    const refined = await boundedExplorerAnswer(viewWithFallback, signal);
    if (refined && refined !== fallback && runGeneration === generation && !signal.aborted) {
      const refinedView: ExplorerView = {
        ...viewWithFallback,
        revision: viewWithFallback.revision + 1,
        recommendation: refined,
      };
      const refinedRun: ExplorerRun = { ...nextRun, view: refinedView };
      activeRun = refinedRun;
      setExplorerContext(refinedRun, refined);
      present(runGeneration, { view: refinedView, effects: [] });
    }
  }
}

export function startExplorerJourney(input: {
  goal: string;
  cityId: string;
  mode: 'demo' | 'live';
  location?: { lat: number; lng: number };
}): void {
  activeAbort?.abort();
  const runGeneration = ++generation;
  activeAbort = new AbortController();
  const signal = activeAbort.signal;
  const city = CITIES.find((candidate) => candidate.id === input.cityId) ?? CITIES[0];
  const intent = classifyExplorerIntent(input.goal);
  const runInput: ExplorerRunInput = {
    query: input.goal,
    dataMode: input.mode === 'live' ? 'live' : 'sample',
    origin: input.location ?? city.center,
    regionCode: city.country === 'UK' ? 'GB' : city.country,
    units: city.country === 'US' ? 'IMPERIAL' : 'METRIC',
    travelMode: intent.travelMode,
    intent,
    maxTravelMinutes: parseTravelMinutes(input.goal),
    surfaceId: 'universal-explorer',
    signal,
  };
  const dependencies: ExplorerDependencies = input.mode === 'live'
    ? { grounding: mapsGroundingProvider, displayRoutes: routesProvider }
    : { grounding: createExplorerFixture(), displayRoutes: demoDisplayRoutes() };
  activeInput = runInput;
  activeDependencies = dependencies;
  activeRun = undefined;
  clearExplorerContext();

  const state = atlas();
  state.dismissLanding();
  state.clearMap();
  state.clearChat();
  genui().clearScenario(EXPLORER_SCOPE);
  state.setResumable(null);
  state.setFollowups([]);
  state.addMsg({ id: uid('user'), role: 'user', text: input.goal, ts: Date.now() });
  state.setRunning(true);

  void runExplorer(runInput, dependencies, (update) => present(runGeneration, update))
    .then(async (run) => {
      await finalizeExplorerRun(runGeneration, run, signal);
    })
    .catch((err: unknown) => {
      if (runGeneration !== generation || activeAbort?.signal.aborted) return;
      atlas().pushToast('bad', `Explorer journey failed: ${err instanceof Error ? err.message : String(err)}`);
    })
    .finally(() => {
      if (runGeneration === generation) {
        state.setRunning(false);
      }
    });
}

export function changeExplorerTravelMode(travelMode: ExplorerTravelMode): void {
  if (!activeRun || !activeInput || !activeDependencies) return;
  activeAbort?.abort();
  const runGeneration = ++generation;
  activeAbort = new AbortController();
  const signal = activeAbort.signal;
  activeInput = { ...activeInput, travelMode, signal };
  const prior = activeRun;
  const state = atlas();
  state.setFollowups([]);
  state.setRunning(true);
  void rerunExplorerRoutes(prior, activeInput, travelMode, activeDependencies, (update) => present(runGeneration, update))
    .then(async (run) => {
      await finalizeExplorerRun(runGeneration, run, signal);
    })
    .catch((err: unknown) => {
      if (runGeneration !== generation || activeAbort?.signal.aborted) return;
      atlas().pushToast('bad', `Failed to update route travel mode: ${err instanceof Error ? err.message : String(err)}`);
    })
    .finally(() => {
      if (runGeneration === generation) {
        state.setRunning(false);
      }
    });
}

export function cancelExplorerJourney(): void {
  generation += 1;
  activeAbort?.abort();
  activeAbort = undefined;
  activeRun = undefined;
  activeInput = undefined;
  activeDependencies = undefined;
  clearExplorerContext();
  atlas().setRunning(false);
}
