// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SurfaceState } from '@/genui/store';
import { useAtlas } from '@/state/store';
import { PlaceCard } from './PlaceCard';

const { dispatchSurfaceAction } = vi.hoisted(() => ({
  dispatchSurfaceAction: vi.fn(),
}));

vi.mock('../actions', () => ({
  dispatchSurfaceAction,
}));

vi.mock('@/services/maps', () => ({
  lib: vi.fn(async () => null),
}));

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const baseSurface: SurfaceState = {
  id: 'universal-explorer',
  catalogId: 'atlas://maps-agentic-ui-catalog',
  scenario: 'explorer',
  components: {},
  dataModel: {},
  rootId: 'root',
  rev: 1,
};

beforeEach(() => {
  dispatchSurfaceAction.mockClear();
  useAtlas.setState({ markers: [] });
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe('PlaceCard Ask about this action', () => {
  it('dispatches a place-specific prompt using node.title', async () => {
    await act(async () => {
      root.render(
        <PlaceCard
          node={{
            id: 'candidate-0-place',
            component: 'PlaceCard',
            placeId: 'ChIJN1t_tDeuEmsRUsoyG83frY4',
            title: 'Blue Bottle Ferry Building',
          }}
          surface={baseSurface}
        />,
      );
      await Promise.resolve();
    });

    const askBtn = [...container.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Ask about this'),
    )!;
    expect(askBtn).toBeDefined();
    await act(async () => {
      askBtn.click();
    });

    expect(dispatchSurfaceAction).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'send_prompt',
        context: { prompt: 'Tell me more about Blue Bottle Ferry Building' },
      }),
    );
  });

  it('falls back to matching marker title instead of generic "this place"', async () => {
    useAtlas.setState({
      markers: [
        {
          id: 'm1',
          position: { lat: 37.79, lng: -122.4 },
          title: 'Sightglass Coffee',
          placeId: 'places/ChIJd8BlQ2BZwokRAFUEcm_qrcA',
        },
      ],
    });
    await act(async () => {
      root.render(
        <PlaceCard
          node={{
            id: 'place-1',
            component: 'PlaceCard',
            placeId: 'ChIJd8BlQ2BZwokRAFUEcm_qrcA',
          }}
          surface={baseSurface}
        />,
      );
      await Promise.resolve();
    });

    const askBtn = [...container.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Ask about this'),
    )!;
    await act(async () => {
      askBtn.click();
    });

    expect(dispatchSurfaceAction).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'send_prompt',
        context: { prompt: 'Tell me more about Sightglass Coffee' },
      }),
    );
  });
});
