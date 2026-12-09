/**
 * @file   apps/web/src/round/RoomPanel.tsx
 * @module web/round
 * @brief  One panel of the result room: it shows its content whole, or scrolls and says so.
 *
 * Responsibility: round 11, piece 2 (kit K127, K135: panels show their content whole; a box that
 *                 scrolls shows "More below"). The result room's panels (./RoomResult: the placings,
 *                 "Closest to winning", the waiting area, the team result and the standings) are
 *                 boxes of a fixed height in the docked grid; where one holds more than that, the kit's
 *                 scroll box (`ScrollBox`, "↓ More below" over its bottom edge, in the panel's own
 *                 colour, `--sk-scroll-fade`, ./roomResult.css) says that it goes on, instead of
 *                 cutting a row or a button with nothing to show it. The box is a named, focusable
 *                 region while it scrolls (`useScrollTabStop`), so a keyboard reaches the rest.
 *                 One component for every game's result: the fix is shared, not per game.
 * Depends on:     react, @seasonal/kit/react (ScrollBox, useScrollTabStop)
 * Used by:        ./RoomResult
 * Spec:           docs/spec/02-game-guess-the-number.md §9
 */
import { ScrollBox, useScrollTabStop } from '@seasonal/kit/react';
import type { ComponentPropsWithoutRef, ReactElement } from 'react';

type PanelProps = ComponentPropsWithoutRef<'div'> & {
  readonly as?: 'div' | 'section';
  // The name the box has as a region while it scrolls.
  readonly label: string;
};

export function RoomPanel({ label, ...props }: PanelProps): ReactElement {
  const scrolls = useScrollTabStop(undefined, label);
  return <ScrollBox {...props} boxRef={scrolls} />;
}
