/**
 * @file   packages/ui/src/RoomPanel.tsx
 * @module ui
 * @brief  One list panel for every game and the platform: it shows its content whole, or scrolls and says so on a line of its own.
 *
 * Responsibility: round 11, piece 2, and round 15, rule a (kit K127, K135: panels show their content whole;
 *                 a box that scrolls says so). The panels (the result room's: the placings,
 *                 "Closest to winning", the waiting area, the team result and the standings; Mind Games' pre-picks) are
 *                 boxes of a fixed height in a grid or a column. The panel is a shell that does not scroll:
 *                 inside it the body scrolls (the kit's scroll box class, its thin scrollbar and `useScrollHint`'s mark), and
 *                 under the body, while more lies below, stands "↓ More below" as a line of the panel's
 *                 own, so it never lies over a row's text (the kit's own sign is a fade drawn over the
 *                 box's bottom edge, which it cannot avoid: it is switched off here, ./roomPanel.css; kit finding in the
 *                 night sheet). The body is a named, focusable region while it scrolls
 *                 (`useScrollTabStop`), so a keyboard reaches the rest. One component for every
 *                 list box (round 16, Q5: moved here from apps/web so a game can use it): the fix is shared, not per game.
 * Depends on:     react, @seasonal/kit/react (useScrollHint, useScrollTabStop), ./roomPanel.css
 * Used by:        apps/web/round (RoomResult, RoundStandings), apps/web/match (WaitingArea),
 *                 games/mind-games/web/PrefsPanel
 * Spec:           docs/spec/02-game-guess-the-number.md §9
 */
import { useScrollHint, useScrollTabStop } from '@seasonal/kit/react';
import { type ComponentPropsWithoutRef, type ReactElement, useCallback, useRef } from 'react';

import '@seasonal/kit/scroll-box.css';
import './roomPanel.css';

type PanelProps = ComponentPropsWithoutRef<'div'> & {
  readonly as?: 'div' | 'section';
  // The name the box has as a region while it scrolls.
  readonly label: string;
  // A class of the scrolling body, for a caller whose styles name the body (the waiting area's players).
  readonly bodyClassName?: string;
};

export function RoomPanel({
  label,
  bodyClassName,
  as: Tag = 'div',
  className,
  children,
  ...props
}: PanelProps): ReactElement {
  const body = useRef<HTMLDivElement | null>(null);
  const stop = useScrollTabStop(undefined, label);
  const more = useScrollHint(body);
  // The Tab stop's ref callback and the hint's ref object share the body.
  const attach = useCallback(
    (el: HTMLDivElement | null) => {
      body.current = el;
      stop(el);
    },
    [stop],
  );
  return (
    <Tag {...props} className={`room-panel ${className ?? ''}`}>
      <div ref={attach} className={`room-panel-body sk-scroll-box ${bodyClassName ?? ''}`}>
        {children}
      </div>
      {more ? <span className="room-panel-more">↓ More below</span> : null}
    </Tag>
  );
}
