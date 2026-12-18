/**
 * AgentCanvas — the agent's one surface.
 *
 * Everything the agent produces (progress, evidence surfaces, the answer, next
 * actions) lives here in one column that is a real part of the layout grid.
 * On narrow viewports the same column becomes a bottom sheet with peek / half /
 * full snap points and direct vertical drag on the grip.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, MapPin, RotateCcw, Share2 } from 'lucide-react';
import { useAtlas } from '@/state/store';
import { SCENARIOS } from '@/scenarios/registry';
import { resumeCopilot, sendToCopilot } from '@/ai/session';
import type { ChatMsg, ScenarioId, ToolEvent } from '@/lib/types';
import { SurfaceView, surfaceHasActiveProgress, surfaceHasShortlistUi } from '@/genui/SurfaceView';
import { useGenui, type SurfaceState } from '@/genui/store';
import { resolveDisplayText, type Dynamic } from '@/genui/protocol';
import { Markdown } from '@/genui/components/Markdown';
import { useAdStudio } from '@/scenarios/adstudio/store';
import { MAX_CREATIVES_PER_SESSION } from '@/scenarios/adstudio/limits';
import { labelForTool } from '@/shell/toolLabels';
import { shareActiveRun } from '@/shell/shareRun';
import { revealMissionIn3D } from '@/mission/controller';
import { RECIPES_BY_ID } from '@/recipes/registry';
import {
  MAX_SHORTLIST_PLACES,
  buildMapsShortlistUrl,
  isValidPlaceId,
  normalizePlaceId,
} from '@/lib/mapsUrl';

/** The follow-up chip that triggers the 3D reveal directly (not via the model). */
const REVEAL_FOLLOWUP = 'Reveal in 3D';

/** Snap points for the mobile sheet. */
export const SHEET_SNAPS = ['peek', 'half', 'full'] as const;
export type SheetSnap = (typeof SHEET_SNAPS)[number];

const DRAG_THRESHOLD_PX = 32;
const TAP_SLOP_PX = 8;

function plainOneLine(raw: string): string {
  return raw
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function summarizePeek(
  active: boolean,
  activeLabel: string,
  msgs: ChatMsg[],
  surfaces: Record<string, SurfaceState>,
): string {
  if (active) return activeLabel;
  for (let i = msgs.length - 1; i >= 0; i--) {
    const m = msgs[i];
    if (m.role === 'model' && m.text?.trim()) {
      return plainOneLine(m.text);
    }
    if (m.role === 'surface' && m.surfaceId) {
      const surface = surfaces[m.surfaceId];
      const recNode = surface?.components['explorer-recommendation'] ?? surface?.components['explorer-empty'];
      if (recNode) {
        const text = resolveDisplayText(recNode.text as Dynamic<unknown> | undefined, surface.dataModel);
        if (text) return plainOneLine(text);
      }
      const firstText = surface
        ? Object.values(surface.components).find((node) => node.component === 'Text' && typeof node.text === 'string')
        : undefined;
      if (firstText && typeof firstText.text === 'string') {
        return plainOneLine(firstText.text);
      }
    }
    if (m.role === 'user' && m.text?.trim()) {
      return plainOneLine(m.text);
    }
  }
  return 'Ask Atlas or choose a starter';
}

interface GroupedStep {
  key: string;
  label: string;
  status: ToolEvent['status'];
  count: number;
}

function groupToolSteps(events: ToolEvent[]): GroupedStep[] {
  const groups: GroupedStep[] = [];
  const byKey = new Map<string, GroupedStep>();
  for (const ev of events) {
    const label = labelForTool(ev.name);
    const key = `${label}:${ev.status}`;
    const existing = byKey.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      const next: GroupedStep = { key, label, status: ev.status, count: 1 };
      byKey.set(key, next);
      groups.push(next);
    }
  }
  return groups;
}

export function AgentCanvas() {
  const scenario = useAtlas((s) => s.activeScenario);
  const cityId = useAtlas((s) => s.cityId);
  const cities = useAtlas((s) => s.cities);
  const msgs = useAtlas((s) => s.transcript);
  const telemetry = useAtlas((s) => s.telemetry);
  const streaming = useAtlas((s) => s.running);
  const resumable = useAtlas((s) => s.resumable);
  const followups = useAtlas((s) => s.followups);
  const markers = useAtlas((s) => s.markers);
  const surfaces = useGenui((s) => s.surfaces);
  const adCreatives = useAdStudio((s) => s.creatives);
  const gatheringAdFacts = useAdStudio((s) => s.gatheringFacts);
  const [snap, setSnap] = useState<SheetSnap>('half');
  const scrollRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const dragRef = useRef<{ pointerId: number; startY: number; moved: boolean } | null>(null);
  const suppressNextClickRef = useRef(false);
  const prevMsgCount = useRef(0);
  const autoScroll = useRef<{ active: boolean; timer: number | null; wasAtBottom: boolean }>({
    active: false,
    timer: null,
    wasAtBottom: true,
  });
  const setViewport = useAtlas((s) => s.setViewport);

  useEffect(() => {
    const el = sheetRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const publish = () => {
      const overlapsMap = window.getComputedStyle(el).position === 'absolute';
      setViewport({ top: 0, right: 0, bottom: overlapsMap ? el.getBoundingClientRect().height : 0, left: 0 });
    };
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(el);
    window.addEventListener('resize', publish);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', publish);
      setViewport({ top: 0, right: 0, bottom: 0, left: 0 });
    };
  }, [setViewport]);

  const mod = SCENARIOS[scenario];
  const runningTools = telemetry.filter((t) => t.status === 'running');
  const latestStreamingMsg = [...msgs].reverse().find((m) => m.streaming);
  const activeSince = runningTools[0]?.ts ?? latestStreamingMsg?.ts;
  const active =
    streaming ||
    runningTools.length > 0 ||
    (scenario === 'adstudio' && (gatheringAdFacts || adCreatives.some((c) => c.status === 'generating')));
  const elapsed = useElapsedLabel(active, activeSince);

  const renderedSurfaces = useMemo(
    () =>
      msgs
        .filter((m): m is ChatMsg & { surfaceId: string } => m.role === 'surface' && Boolean(m.surfaceId))
        .map((m) => surfaces[m.surfaceId])
        .filter((s): s is SurfaceState => Boolean(s)),
    [msgs, surfaces],
  );

  const hasActiveSurfaceProgress = renderedSurfaces.some((s) => surfaceHasActiveProgress(s));
  const hasSurfaceShortlist = renderedSurfaces.some((s) => surfaceHasShortlistUi(s));
  const hasExplorerSurface = renderedSurfaces.some((s) => s.scenario === 'explorer');

  const activeCity = cities.find((c) => c.id === cityId) ?? cities[0];
  const citySuggestions = activeCity?.suggestions?.[scenario];
  const suggestions = citySuggestions?.length
    ? citySuggestions.slice(0, 2)
    : (RECIPES_BY_ID.get(scenario)?.starters ?? mod.suggestions);

  useEffect(() => {
    const region = scrollRef.current;
    if (!region) return;

    const isNewMessage = msgs.length > prevMsgCount.current;
    prevMsgCount.current = msgs.length;
    const sentByUser = isNewMessage && msgs[msgs.length - 1]?.role === 'user';
    if (!sentByUser && !autoScroll.current.wasAtBottom) return;

    autoScroll.current.active = true;
    const surface = region.querySelector<HTMLElement>('.genui-surface:last-of-type');
    const top = surface
      ? surface.getBoundingClientRect().top - region.getBoundingClientRect().top + region.scrollTop
      : region.scrollHeight;
    region.scrollTo({ top, behavior: 'smooth' });
    if (autoScroll.current.timer !== null) window.clearTimeout(autoScroll.current.timer);
    autoScroll.current.timer = window.setTimeout(() => {
      autoScroll.current.active = false;
    }, 500);
  }, [msgs, snap]);

  const onScroll = useCallback((event: React.UIEvent<HTMLDivElement>) => {
    if (autoScroll.current.active) return;
    const el = event.currentTarget;
    autoScroll.current.wasAtBottom = Math.abs(el.scrollHeight - el.scrollTop - el.clientHeight) < 60;
  }, []);

  const onUserScrollIntent = useCallback(() => {
    autoScroll.current.active = false;
    if (autoScroll.current.timer !== null) {
      window.clearTimeout(autoScroll.current.timer);
      autoScroll.current.timer = null;
    }
  }, []);

  useEffect(() => {
    if (active) setSnap((s) => (s === 'peek' ? 'half' : s));
  }, [active]);

  const cycleSnap = useCallback(() => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    setSnap((s) => (s === 'peek' ? 'half' : s === 'half' ? 'full' : 'peek'));
  }, []);

  const onGripPointerDown = useCallback((event: React.PointerEvent<HTMLButtonElement>) => {
    dragRef.current = { pointerId: event.pointerId, startY: event.clientY, moved: false };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture unsupported in synthetic environments.
    }
  }, []);

  const onGripPointerMove = useCallback((event: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (Math.abs(event.clientY - drag.startY) >= TAP_SLOP_PX) {
      drag.moved = true;
    }
  }, []);

  const onGripPointerEnd = useCallback((event: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Ignore release errors.
    }
    const deltaY = event.clientY - drag.startY;
    if (Math.abs(deltaY) >= DRAG_THRESHOLD_PX) {
      suppressNextClickRef.current = true;
      setSnap((current) => {
        const idx = SHEET_SNAPS.indexOf(current);
        if (deltaY < 0) return SHEET_SNAPS[Math.min(SHEET_SNAPS.length - 1, idx + 1)];
        return SHEET_SNAPS[Math.max(0, idx - 1)];
      });
    } else if (drag.moved) {
      suppressNextClickRef.current = true;
    }
  }, []);

  const hasResult = msgs.length > 0;
  const shortlistPlaceIds = Array.from(
    new Set(
      markers
        .map((m) => normalizePlaceId(m.placeId))
        .filter((id) => isValidPlaceId(id)),
    ),
  ).slice(0, MAX_SHORTLIST_PLACES);
  const shortlistUrl =
    !hasSurfaceShortlist && shortlistPlaceIds.length >= 2
      ? buildMapsShortlistUrl(shortlistPlaceIds)
      : null;

  const activeLabel = runningTools.at(-1)
    ? labelForTool(runningTools.at(-1)!.name)
    : scenario === 'adstudio' && adCreatives.some((c) => c.status === 'generating')
      ? 'Generating creatives'
      : scenario === 'adstudio' && gatheringAdFacts
        ? 'Gathering place facts'
        : 'Working on your request';

  const peekSummary = summarizePeek(active, activeLabel, msgs, surfaces);

  return (
    <aside
      ref={sheetRef}
      className={`agent-canvas agent-canvas--${snap}`}
      data-snap={snap}
      aria-label="Atlas agent"
    >
      <button
        type="button"
        className="agent-canvas__grip"
        onClick={cycleSnap}
        onPointerDown={onGripPointerDown}
        onPointerMove={onGripPointerMove}
        onPointerUp={onGripPointerEnd}
        onPointerCancel={onGripPointerEnd}
        aria-label={`Resize the agent panel (currently ${snap})`}
        aria-expanded={snap !== 'peek'}
      >
        <span className="agent-canvas__grip-handle">
          <span className="agent-canvas__grip-bar" aria-hidden="true" />
          <ChevronDown size={15} aria-hidden="true" className="agent-canvas__grip-chevron" />
        </span>
        {snap === 'peek' ? (
          <span className="agent-canvas__peek-summary">{peekSummary}</span>
        ) : null}
      </button>

      <div
        className="agent-canvas__scroll"
        ref={scrollRef}
        onScroll={onScroll}
        onWheel={onUserScrollIntent}
        onTouchStart={onUserScrollIntent}
      >
        {msgs.map((m, i) => (
          <Message key={m.id} msg={m} nextMsg={msgs[i + 1]} scenario={scenario} />
        ))}

        {active && !hasActiveSurfaceProgress && (
          <ActiveWorkPanel
            telemetry={telemetry}
            runningTools={runningTools}
            elapsed={elapsed}
            adStudio={
              scenario === 'adstudio'
                ? {
                    generating: adCreatives.filter((c) => c.status === 'generating').length,
                    ready: adCreatives.filter((c) => c.status === 'ready').length,
                    errors: adCreatives.filter((c) => c.status === 'error').length,
                    total: adCreatives.length,
                    remaining: Math.max(0, MAX_CREATIVES_PER_SESSION - adCreatives.length),
                    gatheringFacts: gatheringAdFacts,
                  }
                : undefined
            }
          />
        )}

        {!hasResult && !active && (
          <div className="agent-canvas__starters">
            <p className="agent-canvas__starters-label">Try</p>
            {suggestions.map((s) => (
              <button key={s} type="button" onClick={() => sendToCopilot(s)} className="agent-canvas__starter" title={s}>
                {s}
              </button>
            ))}
          </div>
        )}

        {!streaming && !active && hasResult && (
          <div className="agent-canvas__actions" aria-label="Suggested next steps">
            {followups.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => (s === REVEAL_FOLLOWUP ? revealMissionIn3D() : sendToCopilot(s))}
                data-testid={s === REVEAL_FOLLOWUP ? 'mission-action' : undefined}
                className="agent-canvas__action"
                title={s}
              >
                <ArrowRight size={13} aria-hidden="true" />
                {s}
              </button>
            ))}
            {resumable && (
              <button
                type="button"
                onClick={() => resumeCopilot()}
                className="agent-canvas__action"
                aria-label="Resume the interrupted request"
                title={resumable}
              >
                <RotateCcw size={13} aria-hidden="true" />
                Resume
              </button>
            )}
            {shortlistUrl && (
              <a
                href={shortlistUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="agent-canvas__action agent-canvas__action--shortlist"
                title="Open pinned places as a shareable Google Maps List"
              >
                <MapPin size={13} aria-hidden="true" />
                Open as Maps List ({shortlistPlaceIds.length}) ↗
              </a>
            )}
            <button
              type="button"
              onClick={() => void shareActiveRun()}
              className="agent-canvas__action agent-canvas__action--share"
              title="Share a link that replays this run live"
            >
              <Share2 size={13} aria-hidden="true" />
              Share this run
            </button>
          </div>
        )}

        {telemetry.length > 0 && (
          <details className="agent-canvas__disclosure">
            <summary>How it worked</summary>
            <div className="agent-canvas__chips">
              {telemetry.slice(-8).map((t) => (
                <ToolChip key={t.id} event={t} scenario={scenario} />
              ))}
            </div>
          </details>
        )}

        <WorkspaceDisclosure key={scenario} scenario={scenario} hide={hasExplorerSurface} />
      </div>
    </aside>
  );
}

/**
 * The recipe's workspace panel: hidden when empty or during Explorer runs, and
 * open by default once the recipe has populated real state.
 */
function WorkspaceDisclosure({ scenario, hide }: { scenario: ScenarioId; hide: boolean }) {
  const mod = SCENARIOS[scenario];
  const populated = mod.useWorkspacePopulated?.() ?? false;
  const [override, setOverride] = useState<boolean | null>(null);

  if (hide || !populated) return null;

  const open = override ?? populated;
  return (
    <details className="agent-canvas__disclosure agent-canvas__disclosure--panel" open={open}>
      <summary
        onClick={(event) => {
          event.preventDefault();
          setOverride(!open);
        }}
      >
        {mod.title} workspace
      </summary>
      <div className="agent-canvas__panel panel-scroll">
        <mod.Panel />
      </div>
    </details>
  );
}

function useElapsedLabel(active: boolean, startTs?: number): string {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [active, startTs]);

  if (!active || !startTs) return '';
  const seconds = Math.max(0, Math.round((now - startTs) / 1000));
  if (seconds < 60) return `${seconds}s`;
  return `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, '0')}s`;
}

function ActiveWorkPanel({
  telemetry,
  runningTools,
  elapsed,
  adStudio,
}: {
  telemetry: ToolEvent[];
  runningTools: ToolEvent[];
  elapsed: string;
  adStudio?: {
    generating: number;
    ready: number;
    errors: number;
    total: number;
    remaining: number;
    gatheringFacts: boolean;
  };
}) {
  const current = runningTools.at(-1);
  const label = current
    ? labelForTool(current.name)
    : adStudio?.generating
      ? `Generating creatives (${adStudio.ready}/${MAX_CREATIVES_PER_SESSION} ready)`
      : adStudio?.gatheringFacts
        ? 'Gathering place facts'
        : 'Working on your request';

  const grouped = groupToolSteps(telemetry);
  const stepCount = telemetry.length;

  return (
    <div className="copilot-progress" role="status" aria-live="polite" aria-label="Atlas work in progress">
      <div className="copilot-progress__row">
        <span className="copilot-progress__spinner" aria-hidden="true" />
        <span className="copilot-progress__title">{label}</span>
        {elapsed ? <span className="copilot-progress__timer">{elapsed}</span> : null}
      </div>

      {stepCount > 0 && (
        <details className="copilot-progress__details">
          <summary className="copilot-progress__summary">
            {stepCount} {stepCount === 1 ? 'step' : 'steps'}
          </summary>
          <div className="copilot-progress__steps">
            {grouped.map((step) => (
              <span key={step.key} className={`copilot-progress__step is-${step.status}`}>
                <span className="copilot-progress__step-icon" aria-hidden="true">
                  {step.status === 'running' ? '·' : step.status === 'ok' ? '✓' : '✕'}
                </span>
                <span>
                  {step.label}
                  {step.count > 1 ? ` ×${step.count}` : ''}
                </span>
              </span>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

function ToolChip({ event, scenario }: { event: ToolEvent; scenario: string }) {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    if (detailsRef.current) detailsRef.current.open = false;
  }, [scenario]);

  const body = (
    <>
      <span aria-hidden="true">{event.status === 'running' ? '◍' : event.status === 'ok' ? '✓' : '✕'}</span>
      <span>{labelForTool(event.name)}</span>
      {event.summary ? <span className="copilot-toolchip__summary">{event.summary}</span> : null}
    </>
  );
  if (!event.details?.length) {
    return <span className={`copilot-toolchip copilot-toolchip--${event.status}`}>{body}</span>;
  }
  return (
    <details ref={detailsRef} className={`copilot-toolchip-details copilot-toolchip-details--${event.status}`}>
      <summary className="copilot-toolchip">{body}</summary>
      <div className="copilot-toolchip-details__body">
        {event.details.map((detail, index) => (
          <div key={`${detail.placeId ?? detail.label}-${index}`} className="copilot-toolchip-details__row">
            <MapPin size={13} aria-hidden="true" />
            <div>
              <div className="copilot-toolchip-details__label">{detail.label}</div>
              {detail.value ? <div className="copilot-toolchip-details__value">{detail.value}</div> : null}
            </div>
          </div>
        ))}
      </div>
    </details>
  );
}

function Message({
  msg,
  nextMsg,
  scenario,
}: {
  msg: ChatMsg;
  nextMsg?: ChatMsg;
  scenario: string;
}) {
  if (msg.role === 'user') {
    return (
      <div className="agent-canvas__user">
        <div className="agent-canvas__user-bubble">{msg.text}</div>
      </div>
    );
  }
  if (msg.role === 'widget') {
    return <GmpWidget token={msg.widgetContextToken} />;
  }
  if (msg.role === 'notice') {
    return (
      <div className="agent-canvas__notice">
        <div className="agent-canvas__notice-title">{msg.notice?.title}</div>
        <div className="agent-canvas__notice-body">{msg.notice?.body}</div>
      </div>
    );
  }
  if (msg.role === 'surface') {
    if (!msg.surfaceId) return null;
    return (
      <div className="genui-surface">
        <SurfaceView surfaceId={msg.surfaceId} />
      </div>
    );
  }
  if (msg.role === 'tool') {
    return null;
  }
  if (msg.streaming && !msg.text) {
    return null;
  }
  return (
    <div className="copilot-message">
      <Markdown text={msg.text ?? ''} />
      {msg.streaming && <span className="copilot-message__cursor" aria-hidden="true"> ▋</span>}
      {!msg.streaming && scenario === 'adstudio' && shouldShowAdStyleFallback(msg, nextMsg) ? (
        <AdStyleFallback />
      ) : null}
    </div>
  );
}

function shouldShowAdStyleFallback(msg: ChatMsg, nextMsg?: ChatMsg): boolean {
  if (nextMsg?.role === 'surface') return false;
  const text = msg.text ?? '';
  return /select .*visual styles? below|choose .*visual styles? below|styles? below/i.test(text);
}

const FALLBACK_AD_STYLES = [
  'warm golden-hour photo',
  'bold flat-color poster',
  'clean premium product ad',
  'rainy-day cozy storefront',
];

function AdStyleFallback() {
  return (
    <div className="copilot-style-fallback" aria-label="Visual style choices">
      {FALLBACK_AD_STYLES.map((style) => (
        <button
          key={style}
          type="button"
          className="copilot-style-fallback__chip"
          onClick={() => sendToCopilot(`Use this visual style: ${style}`)}
        >
          {style}
        </button>
      ))}
    </div>
  );
}

function GmpWidget({ token }: { token?: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (ref.current && token) (ref.current as unknown as { contextToken: string }).contextToken = token;
  }, [token]);
  return (
    <div className="agent-canvas__widget">
      <div className="agent-canvas__widget-label">Grounded with Google Maps</div>
      <gmp-place-contextual ref={ref as never} />
    </div>
  );
}
