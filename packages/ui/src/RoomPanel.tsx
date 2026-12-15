/**
 * @file   packages/ui/src/RoomPanel.tsx
 * @module ui
 * @brief  One list panel for every game and the platform: it shows its content whole, or scrolls and says so with the kit's sign.
 *
 * Responsibility: round 11, piece 2, and round 15, rule a (kit K127, K135: panels show their content whole;
 *                 a box that scrolls says so). The panels (the result room's: the placings,
 *                 "Closest to winning", the waiting area, the team result and the standings; Mind Games' pre-picks) are
 *                 boxes of a fixed height in a grid or a column. The panel is a shell that does not scroll:
 *                 inside it the body scrolls (the kit's scroll box class, its thin scrollbar and `useScrollHint`'s mark), and
 *                 while more lies below the kit's "↓ More below" shows in the box's own bottom border (kit v0.60.4,
 *                 `scroll-box.css`), so it never lies over a row's text and the box's size does not change. The panel has no
 *                 strip of its own (gone with v0.60.3 and v0.60.4, rounds 17 and 18). The body is a named, focusable region while it scrolls
 *                 (`useScrollTabStop`), so a keyboard reaches the rest. One component for every
 *                 list box (round 16, Q5: moved here from apps/web so a game can use it): the fix is shared, not per game.
 *                 A head marked `data-pin="top"` inside the body stays at its top edge (./roomPanel.css), and the viewer's
 *                 row in it shows while their own row is out of sight (./useOwnPin; both round 20).
 *                 Above the strip only whole rows show (the kit's `useWholeRows`, v0.62.0, round 22).
 *                 With `floor` the panel states its least height in rows, the first three (the kit's
 *                 `./useRowsFloor`, K138; O179), for every result list alike.
 * Depends on:     react, @seasonal/kit/react (useScrollHint, useScrollTabStop,
 *                 useWholeRows), ./roomPanel.css, ./useOwnPin
 * Used by:        apps/web/round (RoomResult, RoundStandings), apps/web/match (WaitingArea),
 *                 games/mind-games/web/PrefsPanel
 * Spec:           docs/spec/02-game-guess-the-number.md §9
 */
import { useScrollHint, useScrollTabStop, useWholeRows } from '@seasonal/kit/react';
import { type ComponentPropsWithoutRef, type ReactElement, useCallback, useRef } from 'react';

import '@seasonal/kit/scroll-box.css';
import './roomPanel.css';
import { useOwnPin } from './useOwnPin.js';
import { useRowsFloor } from './useRowsFloor.js';

type PanelProps = ComponentPropsWithoutRef<'div'> & {
  readonly as?: 'div' | 'section';
  // The name the box has as a region while it scrolls.
  readonly label: string;
  // A class of the scrolling body, for a caller whose styles name the body (the waiting area's players).
  readonly bodyClassName?: string;
  // The panel is never lower than this many first rows of its list (./roomPanel.css): for a list in a
  // grid or a column whose height it does not set.
  readonly floor?: number | undefined;
};

export function RoomPanel({
  label,
  bodyClassName,
  as: Tag = 'div',
  className,
  floor,
  children,
  ...props
}: PanelProps): ReactElement {
  const body = useRef<HTMLDivElement | null>(null);
  const stop = useScrollTabStop(undefined, label);
  // The hint marks the body `data-sk-more` while rows lie below: the kit's sign reads that mark.
  useScrollHint(body);
  // Above the "More below" strip only whole rows show (kit v0.62.0, K173).
  useWholeRows(body);
  // The viewer's pinned row shows at the top edge while their own row is out of sight (./useOwnPin).
  useOwnPin(body);
  // Where the floor's last row ends, written on the panel (`--smg-rows-floor`, ./useRowsFloor).
  const rows = useRowsFloor(floor ?? 0);
  // The Tab stop's ref callback and the hint's ref object share the body.
  const attach = useCallback(
    (el: HTMLDivElement | null) => {
      body.current = el;
      stop(el);
    },
    [stop],
  );
  return (
    <Tag
      {...props}
      ref={floor === undefined ? undefined : rows}
      className={`room-panel ${className ?? ''}`}
      data-floor={floor === undefined ? undefined : 'rows'}
    >
      <div ref={attach} className={`room-panel-body sk-scroll-box ${bodyClassName ?? ''}`}>
        {children}
      </div>
    </Tag>
  );
}
