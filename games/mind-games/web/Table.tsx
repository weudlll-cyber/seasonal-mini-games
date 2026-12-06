/**
 * @file   games/mind-games/web/Table.tsx
 * @module games/mind-games/web
 * @brief  The round's table: an oval felt with a rail, the countdown and the cards on it, the
 *         players seated around it; on a phone a felt surface with the seats as a row of chips.
 *
 * Responsibility: 02e §11, the table scene (O200, O202). The felt holds the countdown in large type,
 *                 the same time as the round bar's (`tableClock`, ./phases), and the cards (the
 *                 children). One seat per player of the round sits around the rim, the viewer's
 *                 first and solid at the front, as many as the rim's length holds without overlap
 *                 (./seats), the rest as one "+N more" chip that opens the round bar's Players
 *                 panel; a seat is neutral until the delayed view shows its player's first choice,
 *                 then it carries that season's colour (a hidden switch stays hidden). Every seat
 *                 comes from the delayed view's seats; nothing here counts or decides. In the phone
 *                 scene (./useScene) the table is a felt surface the width of the screen and the
 *                 seats are a row of chips above it, all of them, scrolling sideways. The seats are
 *                 decoration for a screen reader (the Players panel and the lines say the same in
 *                 words); the "+N more" chip is a button. The sky over the table is the layer the
 *                 flights are drawn in (./FlightBand), so one can leave its mover's seat.
 * Depends on:     react, @smg-game/mind-games (views), @smg/game-sdk (PhasedTiming), ./phases,
 *                 ./seats, ./seasons, ./useScene
 * Used by:        ./Scene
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
import type { SceneKind } from './useScene.js';

interface TableProps {
  readonly view: SpectatorView;
  readonly timing?: PhasedTiming | undefined;
  readonly viewerKey: string | null;
  readonly own: Choice | null;
  readonly names: Readonly<Record<string, string>>;
  readonly scene: SceneKind;
  readonly children: ReactNode;
}

// Room for seats until the rim has been measured (a test's layout has no size), and the phone's
// row, which holds every player.
const UNMEASURED = 12;
const ALL = 10_000;

interface Size {
  readonly width: number;
  readonly height: number;
}

// How many seats the rim holds at its current size, followed as the window changes.
function useCapacity() {
  const oval = useRef<HTMLDivElement>(null);
  const [capacity, setCapacity] = useState(UNMEASURED);
  const [size, setSize] = useState<Size>({ width: 500, height: 200 });
  useEffect(() => {
    const el = oval.current;
    if (el == null || typeof ResizeObserver === 'undefined') return;
    const measure = (): void => {
      const { width, height } = el.getBoundingClientRect();
      if (width <= 0 || height <= 0) return;
      setCapacity(capacityOf(width, height));
      setSize({ width, height });
    };
    measure();
    // Measured in the next frame, so a change the seats cause is never read inside the observer's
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
  return { oval, capacity, size };
}

// One seat: the dot in the colour of the choice (neutral before the first), the name, the viewer's
// solid. On the rim it has a place; in the phone's row it has none (and no `data-seat`, so a
// flight does not start from a chip that may be scrolled out of sight).
function SeatChip(p: {
  readonly chip: Chip;
  readonly rim: boolean;
  readonly size: Size;
}): ReactElement {
  const { chip } = p;
  const at = placeOf(chip.angle, p.size.width, p.size.height);
  const style: CSSProperties = {
    ['--mg-dot' as string]: chip.choice === null ? 'transparent' : colorOf(chip.choice),
    ...(p.rim ? { left: `${String(at.x)}%`, top: `${String(at.y)}%` } : {}),
  };
  return (
    <span
      className="mg-seat"
      {...(p.rim ? { 'data-seat': chip.key } : {})}
      data-own={chip.own}
      data-choice={chip.choice ?? ''}
      style={style}
    >
      <span className="mg-seat-dot" aria-hidden="true" />
      <span className="mg-seat-name">{chip.name}</span>
    </span>
  );
}

// "+N more" opens the round bar's Players panel (the platform's button, `focus-players`).
function MoreChip(p: { readonly n: number; readonly angle: number; readonly size: Size }) {
  const at = placeOf(p.angle, p.size.width, p.size.height);
  return (
    <button
      type="button"
      className="mg-seat mg-seat--more"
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
  const { oval, capacity, size } = useCapacity();
  const phone = p.scene === 'phone';
  const rim = rimOf({
    view: p.view,
    viewerKey: p.viewerKey,
    own: p.own,
    names: p.names,
    capacity: phone ? ALL : capacity,
  });
  // "+N more" takes the rim's last place, after the seats (./seats spreads them over the capacity).
  const moreAngle = (360 * rim.chips.length) / (rim.chips.length + 1);
  return (
    <div className="mg-table" data-testid="mind-table" data-scene={p.scene} data-sk-fit-fixed="">
      {phone ? (
        <div className="mg-seats" aria-hidden="true">
          {rim.chips.map((chip) => (
            <SeatChip key={chip.key} chip={chip} rim={false} size={size} />
          ))}
        </div>
      ) : null}
      <div ref={oval} className="mg-oval">
        {phone ? null : (
          <div className="mg-rimline" aria-hidden="true">
            {rim.chips.map((chip) => (
              <SeatChip key={chip.key} chip={chip} rim size={size} />
            ))}
          </div>
        )}
        {rim.more > 0 && !phone ? <MoreChip n={rim.more} angle={moreAngle} size={size} /> : null}
        <div className="mg-felt">
          {p.timing === undefined ? null : (
            <p className="mg-clock" data-testid="table-clock" aria-hidden="true">
              {tableClock(p.timing)}
            </p>
          )}
          {p.children}
        </div>
      </div>
      {/* The layer the flights are drawn in (./FlightBand), over the seats and the cards. */}
      <div className="mg-sky" aria-hidden="true" />
    </div>
  );
}
