import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { AdvancedMarker } from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin, Phone, Star, X } from 'lucide-react';
import { useAtlas } from '@/state/store';
import type { MarkerSpec, PlaceLite } from '@/lib/types';
import { fmtPrice, fmtRating } from '@/lib/format';
import { USAGE_ATTRIBUTION_ID } from '@/lib/config';
import { normalizePlaceId } from '@/lib/mapsUrl';
import { isSafeHref } from '@/genui/actionRegistry';
import { placeDetails } from '@/services/places';
import { lib } from '@/services/maps';

type UiKitStatus = 'idle' | 'loading' | 'ready' | 'unavailable';

function useCompactViewport(): boolean {
  const [compact, setCompact] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 760px)').matches
      : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 760px)');
    const update = () => setCompact(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  return compact;
}

export function MarkerPlaceCard({ marker }: { marker: MarkerSpec }) {
  const selectMarker = useAtlas((s) => s.selectMarker);
  const compact = useCompactViewport();
  const [detail, setDetail] = useState<PlaceLite | null>(null);
  const [loading, setLoading] = useState(false);
  const hasPlaceId = Boolean(normalizePlaceId(marker.placeId));
  const [uiKitStatus, setUiKitStatus] = useState<UiKitStatus>(hasPlaceId ? 'loading' : 'idle');

  useEffect(() => {
    setUiKitStatus(hasPlaceId ? 'loading' : 'idle');
  }, [hasPlaceId, marker.placeId]);

  useEffect(() => {
    let cancelled = false;
    if (marker.meta?.detail) {
      setDetail(marker.meta.detail as PlaceLite);
      setLoading(false);
      return;
    }
    setDetail(null);
    // Only fetch fallback details when there is no live Place ID or UI Kit failed.
    if (!marker.placeId || uiKitStatus === 'ready') return;
    setLoading(true);
    placeDetails(marker.placeId)
      .then((p) => {
        if (!cancelled) setDetail(p);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [marker.placeId, marker.meta?.detail, uiKitStatus]);

  const name = detail?.name ?? marker.title ?? marker.label ?? 'Selected place';
  const rawType = detail?.primaryType ?? marker.category ?? String(marker.meta?.category ?? '');
  const cleanType = rawType && rawType.toLowerCase() !== 'place' ? rawType.replace(/_/g, ' ') : '';
  const accent = marker.color ?? 'var(--brand-b)';
  const showFallbackFields = !hasPlaceId || uiKitStatus === 'unavailable';
  const safeMapsUri = detail?.googleMapsUri && isSafeHref(detail.googleMapsUri) ? detail.googleMapsUri : null;

  const card = (
    <article
      className={`place-popover${compact ? ' place-popover--docked' : ''}`}
      style={{ '--place-accent': accent } as CSSProperties}
    >
      <button
        type="button"
        className="place-popover__close"
        onClick={(e) => {
          e.stopPropagation();
          selectMarker(null);
        }}
        aria-label="Close place details"
      >
        <X size={15} aria-hidden="true" />
      </button>

      {showFallbackFields ? (
        <>
          {detail?.photoUri ? (
            <img className="place-popover__photo" src={detail.photoUri} alt={name} />
          ) : (
            <div className="place-popover__photo place-popover__photo--empty">
              <MapPin size={22} aria-hidden="true" />
            </div>
          )}
          <div className="place-popover__body">
            {cleanType ? <div className="place-popover__eyebrow">{cleanType}</div> : null}
            <h3>{name}</h3>
            {detail?.formattedAddress && <p className="place-popover__address">{detail.formattedAddress}</p>}
            {loading && <p className="place-popover__muted">Loading place details…</p>}
            <div className="place-popover__facts">
              {detail?.rating != null && (
                <span>
                  <Star size={12} fill="currentColor" aria-hidden="true" /> {fmtRating(detail.rating, detail.userRatingCount)}
                </span>
              )}
              {detail?.priceLevel != null && <span>{fmtPrice(detail.priceLevel)}</span>}
              {detail?.openNow != null && (
                <span className={detail.openNow ? 'is-open' : 'is-closed'}>
                  {detail.openNow ? 'Open now' : 'Closed'}
                </span>
              )}
            </div>
            {detail?.editorialSummary && <p className="place-popover__summary">{detail.editorialSummary}</p>}
            {(safeMapsUri || detail?.phone) && (
              <div className="place-popover__actions">
                {safeMapsUri && (
                  <a href={safeMapsUri} target="_blank" rel="noopener noreferrer">
                    <ExternalLink size={13} aria-hidden="true" /> Maps
                  </a>
                )}
                {detail?.phone && (
                  <a href={`tel:${detail.phone}`}>
                    <Phone size={13} aria-hidden="true" /> Call
                  </a>
                )}
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="place-popover__body place-popover__body--uikit">
          {uiKitStatus === 'loading' ? (
            <div className="place-popover__loading" role="status">
              <h3>{name}</h3>
              <p className="place-popover__muted">Loading place details…</p>
            </div>
          ) : null}
          {marker.placeId ? (
            <PlaceUiKitMount
              placeId={marker.placeId}
              accent={accent}
              onStatus={setUiKitStatus}
            />
          ) : null}
        </div>
      )}
    </article>
  );

  if (compact && typeof document !== 'undefined') {
    const mapHost = document.querySelector('.atlas-app-shell__map');
    if (mapHost) return createPortal(card, mapHost);
  }

  return (
    <AdvancedMarker
      position={marker.position}
      zIndex={30}
      clickable={true}
    >
      {card}
    </AdvancedMarker>
  );
}

function PlaceUiKitMount({
  placeId,
  accent,
  onStatus,
}: {
  placeId: string;
  accent: string;
  onStatus: (status: UiKitStatus) => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let disposed = false;
    let element: HTMLElement | null = null;
    const cleanPlaceId = normalizePlaceId(placeId);
    if (!cleanPlaceId) {
      hostRef.current?.replaceChildren();
      onStatus('unavailable');
      return;
    }

    onStatus('loading');
    void (async () => {
      const placesLib = await lib('places').catch(() => null);
      if (disposed || !hostRef.current) return;
      const typedLib = placesLib as unknown as {
        PlaceDetailsCompactElement?: new (opts?: Record<string, unknown>) => HTMLElement;
        PlaceDetailsElement?: new (opts?: Record<string, unknown>) => HTMLElement;
      } | null;
      const LibCtor = typedLib?.PlaceDetailsCompactElement ?? typedLib?.PlaceDetailsElement;
      if (LibCtor) {
        element = new LibCtor({
          internalUsageAttributionIds: [USAGE_ATTRIBUTION_ID],
        });
      } else {
        const ctor = customElements.get('gmp-place-details-compact') ?? customElements.get('gmp-place-details');
        if (!ctor) {
          onStatus('unavailable');
          return;
        }
        element = new (ctor as CustomElementConstructor)();
      }
      element.className = 'place-popover__ui-kit';
      element.setAttribute('orientation', 'horizontal');
      element.style.setProperty('--gmp-mat-color-primary', accent);
      element.setAttribute('place', cleanPlaceId);

      const requestEl = document.createElement('gmp-place-details-place-request');
      requestEl.setAttribute('place', cleanPlaceId);
      element.appendChild(requestEl);

      const contentEl = document.createElement('gmp-place-all-content');
      element.appendChild(contentEl);

      hostRef.current.replaceChildren(element);
      onStatus('ready');
    })();
    return () => {
      disposed = true;
      element?.remove();
      hostRef.current?.replaceChildren();
    };
  }, [accent, onStatus, placeId]);

  return <div ref={hostRef} className="place-popover__ui-kit-host" aria-label="Place details" />;
}
