// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useAtlas } from '@/state/store';
import { useMission } from './store';
import { MissionHeader } from './MissionHeader';
import type { MissionCandidate } from './types';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const CANDIDATE: MissionCandidate = {
  id: 'site-1',
  label: 'North Beach Corner',
  location: { lat: 37.8, lng: -122.41 },
  score: 88,
  rank: 1,
  inspectionState: 'scored',
  evidenceIds: [],
  source: 'demo',
};

beforeEach(() => {
  useMission.getState().reset('sf');
  useAtlas.setState({ drawerOpen: false });
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe('MissionHeader mobile actions', () => {
  it('renders Approve, Create campaign, and Reveal in 3D even when drawerOpen is false (mobile/tablet)', () => {
    useMission.getState().start({ goal: 'Find a cafe corner', cityId: 'sf', mode: 'demo' });
    useMission.getState().setCandidates([CANDIDATE]);
    useMission.getState().transition({ type: 'compare' });

    act(() => root.render(<MissionHeader />));
    expect(container.textContent).toContain('Approve #1 North Beach Corner');

    act(() => {
      useMission.getState().approveDecision('site-1', 'Best visibility');
    });
    expect(container.textContent).toContain('Create campaign');
    expect(container.textContent).toContain('Undo approval');

    act(() => {
      useMission.getState().addArtifact({ id: 'camp-1', kind: 'campaign', label: 'Campaign' });
      useMission.getState().transition({ type: 'complete', campaignArtifactId: 'camp-1' });
    });
    expect(container.textContent).toContain('Reveal in 3D');
  });
});
