import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowRight, KeyRound, LocateFixed, Map as MapIcon, X } from 'lucide-react';
import { GMP_BROWSER_KEY } from '@/lib/config';
import { getGeminiCredentialSnapshot, subscribeGeminiCredential } from '@/ai/client';
import type { LatLng } from '@/lib/types';
import { useAtlas } from '@/state/store';
import { startExplorerJourney } from '@/explorer/controller';
import { sendToCopilot } from '@/ai/session';
import { preflightCapabilities, resolveMissionMode, type CapabilityStatus } from './capabilityPreflight';
import { useGenui } from '@/genui/store';

const DEFAULT_GOAL = 'Coffee within a 10-minute walk';

export const GETTING_STARTED_QUERIES = [
  'Coffee within a 10-minute walk',
  'Park or viewpoint within a 15-minute walk',
] as const;

type LocationState = 'sample' | 'locating' | 'using' | 'error';

export function Landing() {
  const dismissed = useAtlas((state) => state.landingDismissed);
  const cityId = useAtlas((state) => state.cityId);
  const cities = useAtlas((state) => state.cities);
  const apiHealth = useAtlas((state) => state.apiHealth);
  const setKeyDialogOpen = useAtlas((state) => state.setKeyDialogOpen);
  const [goal, setGoal] = useState('');
  const [pendingGoal, setPendingGoal] = useState<string | null>(null);
  const [locationState, setLocationState] = useState<LocationState>('sample');
  const [selectedLocation, setSelectedLocation] = useState<LatLng | null>(null);
  const credential = useSyncExternalStore(
    subscribeGeminiCredential,
    getGeminiCredentialSnapshot,
    getGeminiCredentialSnapshot,
  );
  const [capabilities, setCapabilities] = useState<CapabilityStatus | null>(null);
  const [online, setOnline] = useState(() => typeof navigator === 'undefined' || navigator.onLine !== false);
  const promptRef = useRef<HTMLTextAreaElement>(null);

  const activeCity = cities.find((c) => c.id === cityId) ?? cities[0];

  useEffect(() => {
    if (dismissed) return;
    const controller = new AbortController();
    let active = true;
    setCapabilities((prev) =>
      prev ? { ...prev, apiHealth, mode: resolveMissionMode({ ...prev, apiHealth }) } : null,
    );
    void preflightCapabilities(
      Boolean(GMP_BROWSER_KEY),
      apiHealth,
      credential.source === 'byok',
      controller.signal,
    ).then((status) => {
      if (active) setCapabilities(status);
    }).catch(() => {
      if (!active) return;
      const fallbackBase = {
        browserMaps: Boolean(GMP_BROWSER_KEY),
        serverMaps: false,
        gemini: credential.source === 'byok',
        mapsGrounding: credential.source === 'byok',
        groundingLite: credential.source === 'byok',
        online: typeof navigator === 'undefined' || navigator.onLine !== false,
        apiHealth,
      };
      setCapabilities({ ...fallbackBase, mode: resolveMissionMode(fallbackBase) });
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, [apiHealth, credential.epoch, credential.source, dismissed, online]);

  useEffect(() => {
    const updateOnline = () => setOnline(navigator.onLine !== false);
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);
    return () => {
      window.removeEventListener('online', updateOnline);
      window.removeEventListener('offline', updateOnline);
    };
  }, []);

  useEffect(() => {
    if (!pendingGoal || !capabilities) return;
    if (capabilities.mode === 'live') {
      const nextGoal = pendingGoal;
      setPendingGoal(null);
      startExplorerJourney({
        goal: nextGoal,
        cityId,
        mode: 'live',
        location: selectedLocation ?? undefined,
      });
      return;
    }
    const mapDown = !capabilities.browserMaps || capabilities.apiHealth === 'down';
    if (mapDown && capabilities.gemini && capabilities.online) {
      const nextGoal = pendingGoal;
      setPendingGoal(null);
      useAtlas.getState().dismissLanding();
      useGenui.getState().clearScenario('scout');
      sendToCopilot(nextGoal);
      return;
    }
    setPendingGoal(null);
    if (mapDown) {
      useAtlas.getState().dismissLanding();
      useGenui.getState().clearScenario('scout');
      return;
    }
    if (
      capabilities.browserMaps
      && capabilities.serverMaps
      && capabilities.online
      && capabilities.apiHealth === 'ok'
      && capabilities.gemini === false
    ) {
      setKeyDialogOpen(true);
    }
  }, [capabilities, cityId, pendingGoal, selectedLocation, setKeyDialogOpen]);

  if (dismissed) return null;

  const liveStatus = capabilities?.mode === 'live' ? 'ready' : capabilities ? 'unavailable' : 'checking';
  const mapsReady = Boolean(
    capabilities?.browserMaps && capabilities.serverMaps && capabilities.online && capabilities.apiHealth === 'ok',
  );
  const needsGemini = mapsReady && capabilities?.gemini === false;
  const mapUnavailable = Boolean(
    !GMP_BROWSER_KEY
    || apiHealth === 'down'
    || (capabilities && (!capabilities.browserMaps || capabilities.apiHealth === 'down')),
  );
  const canRunTextFallback = Boolean(mapUnavailable && capabilities?.gemini && capabilities.online);

  const openWorkspace = () => {
    setPendingGoal(null);
    useAtlas.getState().dismissLanding();
    useGenui.getState().clearScenario('scout');
  };

  const stopUsingLocation = () => {
    setSelectedLocation(null);
    setLocationState('sample');
  };

  const useMyLocation = () => {
    if (locationState === 'using') {
      stopUsingLocation();
      return;
    }
    if (!navigator.geolocation) {
      setLocationState('error');
      return;
    }

    setLocationState('locating');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const center = { lat: position.coords.latitude, lng: position.coords.longitude };
        setSelectedLocation(center);
        setLocationState('using');
      },
      () => setLocationState('error'),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    );
  };

  const start = (overrideGoal?: string) => {
    const resolvedGoal = (overrideGoal ?? goal).trim() || DEFAULT_GOAL;
    if (liveStatus === 'checking') {
      if (mapUnavailable && !(overrideGoal ?? goal).trim()) {
        openWorkspace();
        return;
      }
      setPendingGoal(resolvedGoal);
      return;
    }
    if (liveStatus === 'ready') {
      startExplorerJourney({
        goal: resolvedGoal,
        cityId,
        mode: 'live',
        location: selectedLocation ?? undefined,
      });
      return;
    }
    if (canRunTextFallback) {
      openWorkspace();
      sendToCopilot(resolvedGoal);
      return;
    }
    if (mapUnavailable) {
      openWorkspace();
    }
  };

  const submitOrConnect = (overrideGoal?: string) => {
    if (needsGemini) {
      setKeyDialogOpen(true);
      return;
    }
    start(overrideGoal);
  };

  const runStarter = (starter: string) => {
    setGoal(starter);
    submitOrConnect(starter);
  };

  const launchDisabled = liveStatus !== 'ready' && !needsGemini && !mapUnavailable;
  const launchLabel =
    liveStatus === 'ready' || canRunTextFallback
      ? 'Go'
      : liveStatus === 'checking'
        ? 'Checking services'
        : needsGemini
          ? 'Connect Gemini key'
          : mapUnavailable
            ? 'Open workspace'
            : 'Unavailable';

  return (
    <div className="atlas-cold-open">
      <div className="atlas-cold-open__scrim" />
      <header className="atlas-landing-bar">
        <a
          className="atlas-statusbar__home"
          href="/"
          aria-label="Back to Fieldwork"
        >
          <span aria-hidden="true">←</span>
          <span>Fieldwork</span>
        </a>
      </header>
      <main className="atlas-cold-open__content">
        <h1 id="atlas-landing-heading" className="atlas-cold-open__title">
          What do you want to do?
        </h1>

        <section className="glass mission-brief" aria-labelledby="atlas-landing-heading">
          <div className="mission-field">
            <textarea
              ref={promptRef}
              aria-labelledby="atlas-landing-heading"
              placeholder={`Coffee within a 10-min walk in ${activeCity.name}`}
              value={goal}
              onChange={(event) => setGoal(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  submitOrConnect();
                }
              }}
              rows={3}
              autoFocus
            />
          </div>

          {locationState === 'error' ? (
            <p className="mission-location__error" role="status">
              Location unavailable.
            </p>
          ) : null}

          {mapUnavailable ? (
            <p className="mission-fallback-note" role="status">
              {canRunTextFallback
                ? 'Interactive map is unavailable in this browser. Ask a question below or open the workspace to continue.'
                : 'Interactive map is unavailable right now. Open the workspace to continue.'}
            </p>
          ) : null}

          <div className="mission-toolbar">
            <div className="mission-toolbar__left">
              <select
                className="mission-pill mission-pill--city"
                value={cityId}
                onChange={(event) => useAtlas.getState().setCityId(event.target.value)}
                aria-label="City"
              >
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                className={`mission-pill${locationState === 'using' ? ' is-active' : ''}`}
                onClick={useMyLocation}
                disabled={locationState === 'locating'}
                aria-pressed={locationState === 'using'}
                aria-label={
                  locationState === 'using'
                    ? 'Stop using my location'
                    : locationState === 'locating'
                      ? 'Locating'
                      : 'Use my location'
                }
                title={locationState === 'using' ? 'Stop using my location' : 'Use my location'}
              >
                {locationState === 'using' ? <X size={15} aria-hidden="true" /> : <LocateFixed size={15} aria-hidden="true" />}
                <span>
                  {locationState === 'using'
                    ? 'My location'
                    : locationState === 'locating'
                      ? 'Locating…'
                      : 'Near me'}
                </span>
              </button>

              <button
                type="button"
                className="mission-pill"
                onClick={openWorkspace}
                aria-label={mapUnavailable ? 'Open workspace' : 'Open map'}
                title={mapUnavailable ? 'Open workspace' : 'Open map'}
              >
                <MapIcon size={15} aria-hidden="true" />
                <span>{mapUnavailable ? 'Workspace' : 'Map'}</span>
              </button>

              {needsGemini ? (
                <button
                  type="button"
                  className={`mission-pill mission-pill--icon${credential.source === 'byok' ? ' is-active' : ''}`}
                  onClick={() => setKeyDialogOpen(true)}
                  aria-label="Gemini API key"
                  title="Use personal Gemini API key"
                >
                  <KeyRound size={15} aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <button
              type="button"
              className="mission-launch"
              onClick={() => submitOrConnect()}
              disabled={launchDisabled}
              aria-label={launchLabel}
            >
              {liveStatus === 'ready' || canRunTextFallback ? (
                <ArrowRight size={18} aria-hidden="true" />
              ) : liveStatus === 'checking' ? (
                '…'
              ) : needsGemini ? (
                <>
                  Connect key <KeyRound size={15} aria-hidden="true" />
                </>
              ) : mapUnavailable ? (
                'Open workspace'
              ) : (
                'Unavailable'
              )}
            </button>
          </div>
        </section>

        <div className="mission-starters" role="group" aria-label="Getting started queries">
          {GETTING_STARTED_QUERIES.map((starter) => (
            <button
              key={starter}
              type="button"
              className="mission-starter"
              onClick={() => runStarter(starter)}
              disabled={liveStatus === 'unavailable' && !needsGemini && !canRunTextFallback}
            >
              {starter}
            </button>
          ))}
        </div>
      </main>
    </div>
  );
}
