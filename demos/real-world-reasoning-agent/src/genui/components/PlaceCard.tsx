/**
 * PlaceCard — renders live Google place data through Places UI Kit. Footer
 * actions: Show on map (select_place) and Ask about this (send_prompt).
 */
import { useEffect, useRef, useState, type FC } from 'react';
import type { ComponentNode, Dynamic } from '../protocol';
import { resolveDynamic } from '../protocol';
import type { SurfaceState } from '../store';
import { useAtlas } from '@/state/store';
import { lib } from '@/services/maps';
import { USAGE_ATTRIBUTION_ID } from '@/lib/config';
import { normalizePlaceId } from '@/lib/mapsUrl';
import { dispatchSurfaceAction } from '../actions';
import { buildAction } from './actionHelpers';

export const PlaceCard: FC<{
  node: ComponentNode;
  surface: SurfaceState;
  scope?: string;
  defaultOrientation?: 'horizontal' | 'vertical';
}> = ({
  node,
  surface,
  scope,
  defaultOrientation,
}) => {
  const rawPlaceId = resolveDynamic(node.placeId as Dynamic<string> | undefined, surface.dataModel, scope);
  const rawTitle = resolveDynamic(
    (node.title ?? node.label) as Dynamic<string> | undefined,
    surface.dataModel,
    scope,
  );
  const orientationRaw = resolveDynamic(node.orientation as Dynamic<string> | undefined, surface.dataModel, scope);
  const fallbackOrientation =
    defaultOrientation ?? (node.component === 'PlaceDetailsCompact' ? 'horizontal' : 'vertical');
  const orientation =
    orientationRaw === 'horizontal' || orientationRaw === 'vertical'
      ? orientationRaw
      : fallbackOrientation;

  const placeId = normalizePlaceId(rawPlaceId);
  const markerTitle = useAtlas(
    (s) => s.markers.find((m) => normalizePlaceId(m.placeId) === placeId)?.title,
  );
  if (!placeId) return null;

  const placeTitle = (typeof rawTitle === 'string' && rawTitle.trim())
    || (typeof markerTitle === 'string' && markerTitle.trim())
    || '';
  const askPrompt = placeTitle ? `Tell me more about ${placeTitle}` : `Tell me more about place ${placeId}`;

  return (
    <div className={`genui-placecard genui-placecard--${orientation}`}>
      <PlaceUiKitDetails placeId={placeId} orientation={orientation} />
      <div className="genui-placecard__actions">
        <button
          type="button"
          className="genui-btn genui-btn--borderless"
          onClick={() => dispatchSurfaceAction(buildAction('select_place', surface, node.id, { placeId }))}
        >
          Show on map
        </button>
        <button
          type="button"
          className="genui-btn genui-btn--borderless"
          onClick={() =>
            dispatchSurfaceAction(
              buildAction('send_prompt', surface, node.id, { prompt: askPrompt }),
            )
          }
        >
          Ask about this
        </button>
      </div>
    </div>
  );
};

function PlaceUiKitDetails({ placeId, orientation = 'vertical' }: { placeId: string; orientation?: 'horizontal' | 'vertical' }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [unsupported, setUnsupported] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let disposed = false;
    let element: HTMLElement | null = null;
    const cleanPlaceId = normalizePlaceId(placeId);
    if (!cleanPlaceId) {
      setLoading(false);
      return;
    }

    setUnsupported(false);
    setLoading(true);

    void (async () => {
      const placesLib = await lib('places').catch(() => null);
      if (disposed || !hostRef.current) return;

      const extraAttribution =
        typeof window !== 'undefined'
          ? (window as unknown as { A2UI_ATTRIBUTION_ID?: string }).A2UI_ATTRIBUTION_ID
          : undefined;
      const attributionIds = Array.from(
        new Set([USAGE_ATTRIBUTION_ID, ...(extraAttribution ? [extraAttribution] : [])]),
      );

      const typedLib = placesLib as unknown as {
        PlaceDetailsCompactElement?: new (opts?: Record<string, unknown>) => HTMLElement;
        PlaceDetailsElement?: new (opts?: Record<string, unknown>) => HTMLElement;
      } | null;
      const LibCtor = typedLib?.PlaceDetailsCompactElement ?? typedLib?.PlaceDetailsElement;
      if (LibCtor) {
        element = new LibCtor({
          internalUsageAttributionIds: attributionIds,
        });
      } else {
        const ctor = customElements.get('gmp-place-details-compact') ?? customElements.get('gmp-place-details');
        if (!ctor) {
          setUnsupported(true);
          setLoading(false);
          return;
        }
        element = new (ctor as CustomElementConstructor)();
      }
      element.className = 'genui-placecard__ui-kit';
      element.setAttribute('place', cleanPlaceId);
      element.setAttribute('orientation', orientation);
      element.setAttribute('truncation-preferred', '');

      const requestEl = document.createElement('gmp-place-details-place-request');
      requestEl.setAttribute('place', cleanPlaceId);
      element.appendChild(requestEl);

      const contentEl = document.createElement('gmp-place-content-config');
      contentEl.appendChild(document.createElement('gmp-place-media'));
      contentEl.appendChild(document.createElement('gmp-place-rating'));
      contentEl.appendChild(document.createElement('gmp-place-type'));
      contentEl.appendChild(document.createElement('gmp-place-price'));
      contentEl.appendChild(document.createElement('gmp-place-address'));
      contentEl.appendChild(document.createElement('gmp-place-open-now-status'));
      contentEl.appendChild(document.createElement('gmp-place-attribution'));
      element.appendChild(contentEl);

      hostRef.current.replaceChildren(element);
      setLoading(false);
    })();

    return () => {
      disposed = true;
      element?.remove();
      hostRef.current?.replaceChildren();
    };
  }, [placeId, orientation]);

  // States render as siblings of the host (never as React children of hostRef,
  // whose children are owned directly by the effect via replaceChildren).
  return (
    <div className="genui-placecard__ui-kit-wrap">
      <div ref={hostRef} className="genui-placecard__ui-kit-host" aria-label="Google Places UI Kit place details" />
      {loading ? (
        <div className="genui-placecard__loading" role="status">
          Loading place…
        </div>
      ) : null}
      {unsupported ? (
        <div className="genui-placecard__fallback" role="alert">
          Place details are unavailable.
        </div>
      ) : null}
    </div>
  );
}
