/**
 * RecipePicker — choosing what the agent is good at, from inside the composer.
 *
 * Compact 6-item menu with keyboard Arrow/Home/End/Escape navigation and focus
 * return to the trigger button.
 */
import { useEffect, useRef, useState } from 'react';
import { Check, ChevronUp, Sparkles } from 'lucide-react';
import { useAtlas } from '@/state/store';
import { RECIPES } from '@/recipes/registry';
import { switchRecipe } from '@/ai/session';

export function RecipePicker() {
  const activeId = useAtlas((s) => s.activeScenario);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const active = RECIPES.find((recipe) => recipe.id === activeId) ?? RECIPES[0];

  useEffect(() => {
    if (!open) return;

    const menuItems = () =>
      Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]') ?? []);

    const frame = requestAnimationFrame(() => {
      const items = menuItems();
      const activeIdx = RECIPES.findIndex((r) => r.id === activeId);
      items[activeIdx >= 0 ? activeIdx : 0]?.focus();
    });

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
        return;
      }
      const items = menuItems();
      if (!items.length) return;
      const idx = items.indexOf(document.activeElement as HTMLButtonElement);
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        items[(idx + 1 + items.length) % items.length]?.focus();
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        items[(idx - 1 + items.length) % items.length]?.focus();
      } else if (event.key === 'Home') {
        event.preventDefault();
        items[0]?.focus();
      } else if (event.key === 'End') {
        event.preventDefault();
        items[items.length - 1]?.focus();
      }
    };
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onPointer);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onPointer);
    };
  }, [activeId, open]);

  return (
    <div className="recipe-picker" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="recipe-picker__trigger"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Mode: ${active.title}. Change mode`}
        title={active.tagline}
      >
        <Sparkles size={15} aria-hidden="true" style={{ color: 'var(--brand-b)' }} />
        <span className="recipe-picker__name">{active.title}</span>
        <ChevronUp size={14} aria-hidden="true" className={open ? 'is-open' : undefined} />
      </button>

      {open && (
        <div ref={menuRef} className="recipe-picker__menu glass" role="menu" aria-label="Recipes">
          {RECIPES.map((recipe) => {
            const isActive = recipe.id === activeId;
            return (
              <button
                key={recipe.id}
                type="button"
                role="menuitemradio"
                aria-checked={isActive}
                className={`recipe-picker__item-main${isActive ? ' is-active' : ''}`}
                onClick={() => {
                  switchRecipe(recipe.id);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
              >
                <span className="recipe-picker__item-row">
                  <span className="recipe-picker__item-title">{recipe.title}</span>
                  {isActive ? <Check size={14} aria-hidden="true" className="recipe-picker__check" /> : null}
                </span>
                <span className="recipe-picker__item-tagline">{recipe.tagline}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
