/**
 * @file   games/mind-games/web/Table.tsx
 * @module games/mind-games/web
 * @brief  The round's table: an oval felt with a wooden rim, the countdown and the cards on it,
 *         the players' name chips around the rim.
 *
 * Responsibility: 02e §11, the table look (O200). The felt holds the countdown in large type, the
 *                 same time as the round bar's (`tableClock`, ./phases), and the cards (the
 *                 children); one chip per player sits on the rim, the viewer's first and solid, as
 *                 many as the rim's length holds without overlap (./seats), the rest as one "+N
 *                 more" chip that opens the round bar's Players panel. Every chip comes from the
 *                 delayed view's seats; nothing here counts or decides. On a phone (the platform's
 *                 query, ./table.css) the table is a felt box without oval or chips: the countdown
 *                 and the cards in one row. The chips are decoration for a screen reader (the
 *                 Players panel and the lines say the same in words); the "+N more" chip is a button.
 * Depends on:     react, @smg-game/mind-games (views), @smg/game-sdk (PhasedTiming), ./phases,
 *                 ./seats, ./seasons
 * Used by:        ./MindInput, ./FeedPanels
 * Spec:           docs/spec/02e-game-mind-games.md §11
 */
import type { Choice, SpectatorView } from '@smg-game/mind-games';
import type { PhasedTiming } from '@smg/game-sdk';
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react';

import { tableClock } from './phases.js';
import { capacityOf, placeOf, rimOf, type Chip } from './seats.js';
import { colorOf } from './seasons.js';

interface TableProps {
  readonly view: SpectatorView;
  readonly timing?: PhasedTiming | undefined;
  readonly viewerKey: string | null;
  readonly own: Choice | null;
  readonly names: Readonly<Record<string, string>>;
  readonly children: ReactNode;
}

// Room for chips until the rim has been measured (a test's layout has no size).
const UNMEASURED = 12;

// How many chips the oval's rim holds at its current size, followed as the window changes.
function useCapacity() {
  const oval = useRef<HTMLDivElement>(null);
  const [capacity, setCapacity] = useState(UNMEASURED);
  useEffect(() => {
    const el = oval.current;
    if (el === null || typeof ResizeObserver === 'undefined') return;
    const measure = (): void => {
      const { width, height } = el.getBoundingClientRect();
      if (width > 0 && height > 0) setCapacity(capacityOf(width, height));
    };
    measure();
    // Measured in the next frame, so a change the chips cause is never read inside the observer's
    // own delivery ("ResizeObserver loop").
    let frame = 0;
    const watch = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    watch.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
    };
  }, []);
  return { oval, capacity };
}

// One name chip on the rim: the dot in the colour of the choice, the name, the viewer's solid.
function NameChip(p: { readonly chip: Chip }): ReactElement {
  const { chip } = p;
  const at = placeOf(chip.angle);
  const style: CSSProperties = {
    left: `${String(at.x)}%`,
    top: `${String(at.y)}%`,
    ['--mg-dot' as string]: chip.choice === null ? 'transparent' : colorOf(chip.choice),
  };
  return (
    <span
      className="mg-chip"
      data-seat={chip.key}
      data-own={chip.own}
      data-choice={chip.choice ?? ''}
      style={style}
    >
      <span className="mg-chip-dot" aria-hidden="true" />
      <span className="mg-chip-name">{chip.name}</span>
    </span>
  );
}

// "+N more" opens the round bar's Players panel (the platform's button, `focus-players`).
function MoreChip(p: { readonly n: number }): ReactElement {
  const at = placeOf(180);
  return (
    <button
      type="button"
      className="mg-chip mg-chip--more"
      style={{ left: `${String(at.x)}%`, top: `${String(at.y)}%` }}
      onClick={() => {
        document.querySelector<HTMLElement>('[data-testid="focus-players"]')?.click();
      }}
    >
      +{p.n} more
    </button>
  );
}

export function Table(p: TableProps): ReactElement {
  const { oval, capacity } = useCapacity();
  const rim = rimOf({
    view: p.view,
    viewerKey: p.viewerKey,
    own: p.own,
    names: p.names,
    capacity,
  });
  return (
    <div className="mg-table" data-testid="mind-table">
      <div ref={oval} className="mg-oval">
        <div className="mg-rimline" aria-hidden="true">
          {rim.chips.map((chip) => (
            <NameChip key={chip.key} chip={chip} />
          ))}
        </div>
        {rim.more > 0 ? <MoreChip n={rim.more} /> : null}
        <div className="mg-felt">
          {p.timing === undefined ? null : (
            <p className="mg-clock" data-testid="table-clock" aria-hidden="true">
              {tableClock(p.timing)}
            </p>
          )}
          {p.children}
        </div>
      </div>
    </div>
  );
}
