import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAtlas } from '@/state/store';
import { useGenui } from '@/genui/store';
import { changeExplorerTravelMode, startExplorerJourney } from './controller';
import { clearExplorerContext, explorerPromptContext } from './context';

const { generateExplorerAnswer } = vi.hoisted(() => ({
  generateExplorerAnswer: vi.fn(async () => 'Atlas recommends **Sample café A** for this demo.'),
}));
vi.mock('./answer', async (importOriginal) => ({
  ...await importOriginal<typeof import('./answer')>(),
  generateExplorerAnswer,
}));

function reset(): void {
  clearExplorerContext();
  useGenui.getState().reset();
  useAtlas.setState({
    activeScenario: 'concierge',
    landingDismissed: false,
    drawerOpen: true,
    dockMinimized: false,
    markers: [],
    routes: [],
    cameraIntent: null,
    transcript: [],
    resumable: null,
    followups: [],
  });
}

describe('explorer controller', () => {
  beforeEach(reset);

  it('owns one updating surface with top recommendation, Explorer-native followups, and follow-up context', async () => {
    startExplorerJourney({
      goal: 'Find a quiet-work café I can walk to in 15 minutes and check the weather.',
      cityId: 'sf',
      mode: 'demo',
    });
    await vi.waitFor(() => {
      expect(useAtlas.getState().routes).toHaveLength(1);
      expect(useAtlas.getState().running).toBe(false);
    });
    const state = useAtlas.getState();
    const surface = useGenui.getState().surfaces['universal-explorer'];
    expect(state.activeScenario).toBe('concierge');
    expect(surface.scenario).toBe('explorer');
    expect(state.resumable).toBeNull();
    // Recommendation is rendered first inside the surface, with no duplicate trailing model bubble.
    expect(state.transcript.map((message) => message.role)).toEqual(['user', 'surface']);
    const rec = surface.components['explorer-recommendation'];
    expect(rec?.text).toMatch(/Sample preview.*Sample café A/i);
    expect(rec?.text).toMatch(/fictional demo data/i);
    const rootChildren = surface.components.root.children as string[];
    expect(rootChildren.indexOf('explorer-recommendation')).toBeLessThan(rootChildren.indexOf('candidate-0-column'));
    // Follow-ups are Explorer-native (naming the candidates), never unrelated Concierge defaults.
    expect(state.followups.length).toBeGreaterThanOrEqual(2);
    expect(state.followups.some((f) => f.includes('Sample café A'))).toBe(true);
    expect(state.followups.join(' ')).not.toMatch(/postcard|itinerary/i);
    // Explorer context is saved for follow-up CopilotEngine turns.
    const ctx = explorerPromptContext();
    expect(ctx).toContain('Active explorer shortlist');
    expect(ctx).toContain('Sample café A');
    expect(ctx).toContain('WALK within 15 minutes');
    expect(Object.keys(useGenui.getState().surfaces)).toEqual(['universal-explorer']);
    expect(state.markers).toHaveLength(3);
  });

  it('keeps the surface identity and coherently replaces the winner route for a counterfactual', async () => {
    startExplorerJourney({ goal: 'Find a quiet-work café within 15 minutes.', cityId: 'sf', mode: 'demo' });
    await vi.waitFor(() => expect(useAtlas.getState().routes).toHaveLength(1));
    await vi.waitFor(() => expect(useAtlas.getState().running).toBe(false));
    const surface = useGenui.getState().surfaces['universal-explorer'];
    const initialRevision = surface.rev;
    changeExplorerTravelMode('DRIVE');
    await vi.waitFor(() => {
      expect(useGenui.getState().surfaces['universal-explorer'].rev).toBeGreaterThan(initialRevision);
      expect(useAtlas.getState().markers[0]?.placeId).toBe('synthetic-candidate-b');
      expect(useAtlas.getState().running).toBe(false);
    });
    expect(Object.keys(useGenui.getState().surfaces)).toEqual(['universal-explorer']);
    expect(useAtlas.getState().routes).toHaveLength(1);
    expect(useAtlas.getState().routes[0]?.path.at(-1)).toEqual({ lat: 37.792, lng: -122.401 });
    expect(explorerPromptContext()).toContain('DRIVE within 15 minutes');
    expect(explorerPromptContext()).toContain('Top recommendation: Sample café B');
    expect(generateExplorerAnswer).not.toHaveBeenCalled();
  });
});
