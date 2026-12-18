import { useAtlas } from '@/state/store';

const COLOR = {
  info: 'var(--info)',
  good: 'var(--good)',
  warn: 'var(--warn)',
  bad: 'var(--bad)',
} as const;

export function Toasts() {
  const toasts = useAtlas((s) => s.toasts);
  const dismiss = useAtlas((s) => s.dismissToast);
  if (!toasts.length) return null;

  return (
    <div className="atlas-toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => dismiss(t.id)}
          className="atlas-toast"
          aria-label={`Dismiss notification: ${t.text}`}
        >
          <span className="atlas-toast__dot" style={{ background: COLOR[t.kind] }} aria-hidden="true" />
          <span className="atlas-toast__text">{t.text}</span>
        </button>
      ))}
    </div>
  );
}
