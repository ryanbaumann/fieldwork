/**
 * EtaSummary — a compact ETA row (Atlas A2UI v0.9 subset). Shows a Lucide mode
 * icon (walk/drive/transit/bike), the resolved duration, and an optional distance.
 */
import type { FC } from 'react';
import { Bike, Car, Footprints, TrainFront } from 'lucide-react';
import type { ComponentNode, Dynamic } from '../protocol';
import { resolveDisplayText } from '../protocol';
import type { SurfaceState } from '../store';

type Mode = 'walk' | 'drive' | 'transit' | 'bike';

function ModeIcon({ mode }: { mode: Mode }) {
  switch (mode) {
    case 'walk':
      return <Footprints size={14} aria-hidden="true" />;
    case 'drive':
      return <Car size={14} aria-hidden="true" />;
    case 'transit':
      return <TrainFront size={14} aria-hidden="true" />;
    case 'bike':
      return <Bike size={14} aria-hidden="true" />;
  }
}

const VALID_MODES = new Set<string>(['walk', 'drive', 'transit', 'bike']);

export const EtaSummary: FC<{ node: ComponentNode; surface: SurfaceState; scope?: string }> = ({
  node,
  surface,
  scope,
}) => {
  const duration = resolveDisplayText(node.duration as Dynamic<unknown> | undefined, surface.dataModel, scope);
  const distance = resolveDisplayText(node.distance as Dynamic<unknown> | undefined, surface.dataModel, scope);
  const modeRaw = resolveDisplayText(node.mode as Dynamic<unknown> | undefined, surface.dataModel, scope);
  const mode = VALID_MODES.has(modeRaw) ? (modeRaw as Mode) : undefined;
  if (!duration) return null;

  return (
    <div className="genui-eta">
      {mode ? (
        <span className="genui-eta__mode" aria-hidden="true">
          <ModeIcon mode={mode} />
        </span>
      ) : null}
      <span className="genui-eta__duration">{duration}</span>
      {distance ? <span className="genui-eta__distance">{distance}</span> : null}
    </div>
  );
};
