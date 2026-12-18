import { useAtlas } from '@/state/store';
import { AlertCircle, X } from 'lucide-react';

/**
 * Calm, honest failure state for when Google Maps can't load (missing key,
 * referrer-restricted key, or a required API not enabled on the project).
 * Sits cleanly inside `.atlas-app-shell__map` without obstructing the bottom sheet.
 */
export function MapErrorNotice() {
  const apiHealth = useAtlas((s) => s.apiHealth);
  const landingDismissed = useAtlas((s) => s.landingDismissed);
  const setApiHealth = useAtlas((s) => s.setApiHealth);

  if (apiHealth === 'ok' || !landingDismissed) return null;

  if (apiHealth === 'degraded') {
    return (
      <div className="map-notice map-notice--degraded" role="status" aria-live="polite">
        <AlertCircle size={18} color="var(--warn)" aria-hidden="true" />
        <div className="map-notice__text">
          <strong>Rate limit reached.</strong> Some features may be temporarily unresponsive.
        </div>
        <button
          type="button"
          className="map-notice__dismiss"
          aria-label="Dismiss rate limit notice"
          onClick={() => setApiHealth('ok')}
        >
          <X size={15} aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div className="map-notice-overlay">
      <div className="map-notice-card" role="status" aria-live="polite">
        <div className="map-notice-card__head">
          <h2 className="map-notice-card__title">Map couldn't load</h2>
          <button
            type="button"
            className="map-notice__dismiss"
            aria-label="Dismiss map notice"
            onClick={() => setApiHealth('ok')}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <p className="map-notice-card__body">
          Google Maps did not initialize in this browser. Text and AI queries in the agent panel still work.
        </p>
        <ul className="map-notice-card__list">
          <li><code>VITE_GMP_API_KEY</code> is missing from this environment</li>
          <li>The browser key's HTTP-referrer restriction blocks this origin</li>
          <li>A required Google Maps API is not enabled on the project</li>
        </ul>
      </div>
    </div>
  );
}
