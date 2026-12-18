import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  Box,
  ExternalLink,
  FileCode2,
  KeyRound,
  Map as MapIcon,
  MoreHorizontal,
} from 'lucide-react';
import { useAtlas } from '@/state/store';
import { getGeminiCredentialSnapshot, subscribeGeminiCredential } from '@/ai/client';
import { HowItsBuilt } from '@/shell/HowItsBuilt';

const SOURCE_URL = 'https://github.com/ryanbaumann/fieldwork/tree/main/demos/real-world-reasoning-agent';

export function StatusBar() {
  const health = useAtlas((s) => s.apiHealth);
  const cities = useAtlas((s) => s.cities);
  const cityId = useAtlas((s) => s.cityId);
  const setKeyDialogOpen = useAtlas((s) => s.setKeyDialogOpen);
  const [howOpen, setHowOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuWrapRef = useRef<HTMLDivElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const credential = useSyncExternalStore(
    subscribeGeminiCredential,
    getGeminiCredentialSnapshot,
    getGeminiCredentialSnapshot,
  );

  useEffect(() => {
    if (!menuOpen) return;
    const items = () =>
      Array.from(
        menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [],
      );

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMenuOpen(false);
        menuBtnRef.current?.focus();
        return;
      }
      const list = items();
      if (!list.length) return;
      const idx = list.indexOf(document.activeElement as HTMLElement);
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        list[(idx + 1 + list.length) % list.length]?.focus();
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        list[(idx - 1 + list.length) % list.length]?.focus();
      } else if (event.key === 'Home') {
        event.preventDefault();
        list[0]?.focus();
      } else if (event.key === 'End') {
        event.preventDefault();
        list[list.length - 1]?.focus();
      }
    };

    const onPointerDown = (event: MouseEvent) => {
      if (!menuWrapRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };

    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onPointerDown);
    };
  }, [menuOpen]);

  const showHealth = health !== 'ok';
  const dot = health === 'degraded' ? 'var(--warn)' : 'var(--bad)';
  const healthLabel = health === 'degraded' ? 'Degraded' : 'Offline';
  const healthTitle =
    health === 'degraded'
      ? 'Some services are slow or rate-limited'
      : 'Google Maps failed to load';

  return (
    <>
      <header className="glass atlas-statusbar">
        <div className="atlas-statusbar__left">
          <a
            className="atlas-statusbar__home"
            href="/"
            aria-label="Back to Fieldwork"
          >
            <span aria-hidden="true">←</span>
            <span>Fieldwork</span>
          </a>
          <span className="atlas-statusbar__brand">Atlas</span>
          {showHealth && (
            <span className="atlas-statusbar__health" role="status" title={healthTitle}>
              <span className="atlas-statusbar__dot" style={{ background: dot }} aria-hidden="true" />
              <span className="atlas-statusbar__hide-xs">{healthLabel}</span>
            </span>
          )}
        </div>

        <div className="atlas-statusbar__controls">
          <select
            className="atlas-statusbar__city"
            value={cityId}
            onChange={(e) => useAtlas.getState().setCityId(e.target.value)}
            aria-label="City"
          >
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <MapModeToggle />

          <div className="atlas-statusbar__menu-wrap" ref={menuWrapRef}>
            <button
              ref={menuBtnRef}
              type="button"
              className="atlas-statusbar__more"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="More options"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              title="More options"
            >
              <MoreHorizontal size={18} aria-hidden="true" />
            </button>

            {menuOpen && (
              <div
                ref={menuRef}
                className="atlas-statusbar__menu"
                role="menu"
                aria-label="Atlas options"
              >
                <button
                  type="button"
                  role="menuitem"
                  className="atlas-statusbar__menu-item"
                  onClick={() => {
                    setMenuOpen(false);
                    setHowOpen(true);
                  }}
                >
                  <FileCode2 size={15} aria-hidden="true" />
                  <span>How it's built</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="atlas-statusbar__menu-item"
                  onClick={() => {
                    setMenuOpen(false);
                    setKeyDialogOpen(true);
                  }}
                >
                  <KeyRound size={15} aria-hidden="true" />
                  <span>{credential.source === 'byok' ? 'Personal AI key' : 'AI key'}</span>
                </button>
                <a
                  role="menuitem"
                  className="atlas-statusbar__menu-item"
                  href={SOURCE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuOpen(false)}
                >
                  <ExternalLink size={15} aria-hidden="true" />
                  <span>Source</span>
                </a>
              </div>
            )}
          </div>
        </div>
      </header>
      <HowItsBuilt open={howOpen} onClose={() => setHowOpen(false)} returnFocusRef={menuBtnRef} />
    </>
  );
}

/**
 * Switch the map between the 2D vector basemap and the photorealistic 3D map.
 */
function MapModeToggle() {
  const mode = useAtlas((s) => s.mapMode);
  const setMapMode = useAtlas((s) => s.setMapMode);
  const is3d = mode === '3d';
  return (
    <button
      type="button"
      className="atlas-statusbar__mode"
      onClick={() => setMapMode(is3d ? '2d' : '3d')}
      aria-pressed={is3d}
      aria-label={is3d ? 'Switch to 2D map' : 'Switch to 3D map'}
      title={is3d ? 'Switch to 2D map' : 'Switch to photorealistic 3D map'}
    >
      {is3d ? <Box size={15} aria-hidden="true" /> : <MapIcon size={15} aria-hidden="true" />}
      <span>{is3d ? '3D' : '2D'}</span>
    </button>
  );
}
