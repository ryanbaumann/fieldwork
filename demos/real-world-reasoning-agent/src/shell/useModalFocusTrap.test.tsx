// @vitest-environment jsdom
import { act, useRef, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { useModalFocusTrap } from './useModalFocusTrap';
import { Text } from '@/genui/components/Text';
import type { SurfaceState } from '@/genui/store';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function Harness() {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useModalFocusTrap(open, dialogRef, { initialFocusRef: closeRef });

  return (
    <div>
      <button type="button" data-trigger onClick={() => setOpen(true)}>Open</button>
      {open ? (
        <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true">
          <button ref={closeRef} type="button" data-close onClick={() => setOpen(false)}>Close</button>
          <button type="button" data-last>Action</button>
        </div>
      ) : null}
    </div>
  );
}

describe('useModalFocusTrap', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      cb(0);
      return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', () => {});
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  });

  it('focuses initial control on open, traps Tab and Shift+Tab, and restores focus on close', () => {
    act(() => root.render(<Harness />));
    const trigger = container.querySelector<HTMLButtonElement>('[data-trigger]')!;
    trigger.focus();
    expect(document.activeElement).toBe(trigger);

    act(() => trigger.click());
    const closeBtn = container.querySelector<HTMLButtonElement>('[data-close]')!;
    const lastBtn = container.querySelector<HTMLButtonElement>('[data-last]')!;
    expect(document.activeElement).toBe(closeBtn);

    // Shift+Tab from first wraps to last.
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, cancelable: true }));
    });
    expect(document.activeElement).toBe(lastBtn);

    // Tab from last wraps to first.
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', cancelable: true }));
    });
    expect(document.activeElement).toBe(closeBtn);

    // Closing restores focus to trigger.
    act(() => closeBtn.click());
    expect(document.activeElement).toBe(trigger);
  });
});

describe('Text heading semantics', () => {
  it('renders h1 variant as <h2> so the page keeps a single <h1>', () => {
    const surface: SurfaceState = {
      id: 's1',
      catalogId: 'atlas://test',
      scenario: 'scout',
      components: {},
      dataModel: {},
      rootId: 'root',
      rev: 1,
    };
    const html = renderToStaticMarkup(
      <Text node={{ id: 't1', component: 'Text', variant: 'h1', text: 'Site summary' }} surface={surface} />,
    );
    expect(html).toContain('<h2');
    expect(html).not.toContain('<h1');
  });
});
