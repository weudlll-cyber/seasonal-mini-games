/**
 * @file   games/mind-games/web/FlightBand.tsx
 * @module games/mind-games/web
 * @brief  The flight band between the choice buttons and their counts.
 *
 * Responsibility: 02e §11.1. The flights are drawn in the table's sky, a layer over the whole
 *                 table (the band's own box outside a table), so one can start at a name chip on
 *                 the rim; the band keeps their row. Each released view that moves someone starts
 *                 one wave (./flights): the cards and the labels are measured as it starts, every
 *                 flight placed, its times taken from what is left before the result screen (the
 *                 round's time-up: the plan's end and the host's hold; shortened only when that is
 *                 short), and the wave drawn until it has flown, stood and faded, then removed; a
 *                 coin is marked `data-sk-motion` while it flies. A new wave never cuts an earlier
 *                 one short, but where it lands it makes a coin of an earlier wave still standing
 *                 there fade at once. A flight is the coin of its old season (none for a first
 *                 choice), the coin of its new one and above it its name or its "×N"; a card's
 *                 "+N" in its last slot counts the players it had no room for. Hidden from screen
 *                 readers and the pointer: the lines and counts say the same in words, and a click
 *                 goes through to the card. With reduced motion nothing flies. `onAir` reports the
 *                 flights in the air, so the cards' numbers rise as the coins land (O220).
 * Depends on:     react, react-dom, @smg/game-sdk (PhasedTiming), @smg-game/mind-games (options,
 *                 views), ./flights, ./flightTimes, ./chipOrigins, ./seasons, ./useScene
 * Used by:        ./ChoiceButtons
 * Spec:           docs/spec/02e-game-mind-games.md §11.1
 */
import { SeasonIcon } from '@seasonal/kit/react';
import { optionsOf, type Choice, type SpectatorView } from '@smg-game/mind-games';
import type { PhasedTiming } from '@smg/game-sdk';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';

import { hostOf, labelOf, labelWidths, layoutOf } from './bandLayout.js';
import {
  COIN_TOP,
  placeWave,
  waveOf,
  type Flight,
  type Layout,
  type More,
  type Placed,
} from './flights.js';
import { FADE_MS, GONE_MS, landed, timesFor, type Timed } from './flightTimes.js';
import { seasonsOf } from './seasons.js';
import { sceneNow } from './useScene.js';

const REDUCED = '(prefers-reduced-motion: reduce)';

const matches = (query: string): boolean =>
  typeof window.matchMedia === 'function' && window.matchMedia(query).matches;

const px = (n: number): string => `${String(n)}px`;
const ms = (n: number): string => `${String(n)}ms`;

// What is left before the result screen (the round's time-up, T384); without it, all the time.
const leftOf = (t: PhasedTiming | undefined): number =>
  t === undefined ? Infinity : t.endsAt - t.now();

interface Wave extends Timed {
  // Its coins' top in px from the host's top: the band's, plus the coin's place in it.
  readonly top: number;
  // Where it is drawn: the table's sky (./hostOf), or null in the band itself.
  readonly sky: HTMLElement | null;
  readonly flights: readonly Flight[];
  readonly placed: readonly Placed[];
  readonly more: readonly More[];
  // Its coins have landed: its players now count on their cards (./shownCounts).
  readonly down: boolean;
}

// The flights are placed against the layout of the moment: where the cards move or change size
// (the table gives way to the felt box, the window is resized) `again` places the flights in the
// air anew, so they land in their cards where those now are.
function useOnResize(band: RefObject<HTMLDivElement | null>, again: () => void): void {
  const last = useRef(again);
  last.current = again;
  useEffect(() => {
    const row = band.current?.parentElement;
    if (row == null || typeof ResizeObserver === 'undefined') return;
    let seen = false;
    const watch = new ResizeObserver(() => {
      if (seen) last.current();
      seen = true;
    });
    watch.observe(row);
    return () => {
      watch.disconnect();
    };
  }, [band]);
}

// A wave's coin row in px from the host's top: the band's top and the coin's place in it, at the
// picture's scale (O211).
const coinTop = (layout: Layout): number => layout.bandTop + COIN_TOP * (layout.unit ?? 1);

// A wave placed again against the page as it is now; its times and what it holds stay.
function placedAgain(
  w: Wave,
  band: HTMLElement,
  view: SpectatorView,
  names: Readonly<Record<string, string>>,
): Wave {
  const widths = labelWidths(band, w.flights, names);
  const layout = layoutOf(band, optionsOf(view.rules.allOption), widths);
  return { ...w, top: coinTop(layout), ...placeWave(w.flights, layout) };
}

// The waves on the page: each released view that moves someone adds one; each leaves at its
// own end, and its landing may make an earlier one fade at once.
function useWaves(
  view: SpectatorView,
  band: RefObject<HTMLDivElement | null>,
  names: Readonly<Record<string, string>>,
  timing: PhasedTiming | undefined,
) {
  const clock = useRef(timing);
  clock.current = timing;
  const prev = useRef<SpectatorView | null>(null);
  const last = useRef(0);
  const [waves, setWaves] = useState<readonly Wave[]>([]);
  // A layout effect: the wave holds back its players' numbers before the new counts are painted.
  useLayoutEffect(() => {
    // The phone scene (./useScene): no names, first choices rise from below.
    const flights = waveOf(prev.current, view, sceneNow() === 'phone');
    prev.current = view;
    if (flights.length === 0 || matches(REDUCED) || band.current === null) return;
    const widths = labelWidths(band.current, flights, names);
    const layout = layoutOf(band.current, optionsOf(view.rules.allOption), widths);
    const { placed, more } = placeWave(flights, layout);
    last.current += 1;
    const id = last.current;
    const cards = [...new Set([...placed.map((p) => p.flight.to), ...more.map((m) => m.to)])];
    const times = timesFor(leftOf(clock.current));
    const top = coinTop(layout);
    const sky = hostOf(band.current);
    const wave: Wave = {
      id,
      start: performance.now(),
      ...times,
      top,
      sky: sky === band.current ? null : sky,
      flights,
      cards,
      gone: [],
      placed,
      more,
      down: false,
    };
    setWaves((w) => [...w, wave]);
  }, [view, band, names]);
  const now = useRef({ view, names });
  now.current = { view, names };
  useOnResize(band, () => {
    const el = band.current;
    if (el !== null)
      setWaves((all) => all.map((w) => placedAgain(w, el, now.current.view, now.current.names)));
  });
  const land = useCallback((id: number) => {
    setWaves((w) => landed(w, id).map((x) => (x.id === id ? { ...x, down: true } : x)));
  }, []);
  const end = useCallback((id: number) => {
    setWaves((w) => w.filter((x) => x.id !== id));
  }, []);
  return { waves, land, end };
}

function Coin(p: { readonly choice: Choice; readonly className: string }): ReactElement {
  return (
    <span className={`${p.className} sk-after-fit`} data-choice={p.choice}>
      {seasonsOf(p.choice).map((s) => (
        <SeasonIcon key={s} season={s} size="var(--mg-glyph)" decorative />
      ))}
    </span>
  );
}

// A wave's own times and its coins' top for the CSS (the flights are drawn outside the band, so
// the fade times travel with them).
const timesOf = (w: Wave) => ({
  ['--mg-top' as string]: px(w.top),
  ['--mg-fade' as string]: ms(FADE_MS),
  ['--mg-gone' as string]: ms(GONE_MS),
  ['--mg-fly' as string]: ms(w.fly),
  ['--mg-fade-at' as string]: ms(w.fly + w.stand),
});

function Flying(p: {
  readonly placed: Placed;
  readonly wave: Wave;
  readonly names: Readonly<Record<string, string>>;
}): ReactElement {
  const { flight: f, from, fromY, to, scale, viaY } = p.placed;
  const label = labelOf(f, p.names);
  return (
    <span
      className="mg-flight sk-after-fit"
      data-first={f.from === null}
      data-from={f.from ?? ''}
      data-to={f.to}
      data-sk-motion={p.wave.down ? undefined : ''}
      data-gone={p.wave.gone.includes(f.to)}
      data-via={viaY !== null}
      // The row below the cards (./flights: a start below the landing row): its label goes under
      // the coin along it, clear of the cards' last line (./flights.css, O211 fix 1).
      data-row={viaY === null ? undefined : fromY > 0 ? 'below' : 'above'}
      style={{
        ...timesOf(p.wave),
        ['--mg-from' as string]: px(from),
        ['--mg-from-y' as string]: px(fromY),
        ['--mg-via-y' as string]: px(viaY ?? 0),
        ['--mg-to' as string]: px(to),
        ['--mg-s' as string]: String(scale),
      }}
    >
      {f.from === null ? null : <Coin choice={f.from} className="mg-flight-from" />}
      <Coin choice={f.to} className="mg-flight-to" />
      {label === null ? null : <span className={label.className}>{label.text}</span>}
    </span>
  );
}

// One wave: it lands when it has flown and is removed when it has stood and faded.
function Airborne(p: {
  readonly wave: Wave;
  readonly land: (id: number) => void;
  readonly end: (id: number) => void;
  readonly names: Readonly<Record<string, string>>;
}): ReactElement {
  const { wave, land, end } = p;
  useLayoutEffect(() => {
    const timers = [
      window.setTimeout(() => {
        land(wave.id);
      }, wave.fly),
      window.setTimeout(
        () => {
          end(wave.id);
        },
        wave.fly + wave.stand + FADE_MS,
      ),
    ];
    return () => {
      for (const t of timers) window.clearTimeout(t);
    };
  }, [wave.id, wave.fly, wave.stand, land, end]);
  const drawn = (
    <>
      {wave.placed.map((one) => (
        <Flying key={one.flight.key} placed={one} wave={wave} names={p.names} />
      ))}
      {wave.more.map(({ to, at, scale, n }) => (
        <span
          key={to}
          className="mg-more sk-after-fit"
          data-to={to}
          data-sk-motion={wave.down ? undefined : ''}
          data-gone={wave.gone.includes(to)}
          style={{
            ...timesOf(wave),
            ['--mg-to' as string]: px(at),
            ['--mg-s' as string]: String(scale),
          }}
        >
          +{n}
        </span>
      ))}
    </>
  );
  return wave.sky === null ? drawn : createPortal(drawn, wave.sky);
}

export function FlightBand(p: {
  readonly view: SpectatorView;
  readonly names: Readonly<Record<string, string>>;
  readonly timing?: PhasedTiming | undefined;
  // Told, whenever a wave starts or lands, the flights of the waves still in the air, so the cards'
  // numbers rise as the coins land (./shownCounts).
  readonly onAir: (flights: readonly (readonly Flight[])[]) => void;
}): ReactElement {
  const band = useRef<HTMLDivElement>(null);
  const { waves, land, end } = useWaves(p.view, band, p.names, p.timing);
  const { onAir } = p;
  useLayoutEffect(() => {
    onAir(waves.filter((w) => !w.down).map((w) => w.flights));
  }, [waves, onAir]);
  return (
    <div ref={band} className="mg-band" aria-hidden="true" data-testid="flight-band">
      {waves.map((wave) => (
        <Airborne key={wave.id} wave={wave} land={land} end={end} names={p.names} />
      ))}
    </div>
  );
}
