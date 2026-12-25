/**
 * @file   packages/ui/src/RoomPanel.tsx
 * @module ui
 * @brief  One list panel for every game and the platform: it shows its content whole, or scrolls and says so with the kit's sign.
 *
 * Responsibility: round 11, piece 2, and round 15, rule a (kit K127, K135: panels show their content whole;
 *                 a box that scrolls says so). The panels (the result room's: the placings,
 *                 "Closest to winning", the waiting area, the team result and the standings; Mind Games' pre-picks) are
 *                 boxes of a fixed height in a grid or a column. The panel is a shell that does not scroll:
 *                 inside it the body is the kit's `ScrollBox`: its "More below" an overlay over the
 *                 box's bottom edge (v0.67.0), and the viewer's pinned row (`data-sk-own`, its copy
 *                 `data-sk-own-pin`, v0.65.0; the kit answers only for a copy that is a child of the
 *                 body itself, v0.65.2, so a head that must stand above that copy is given as `head` and
 *                 stays outside the body). The body is a named, focusable region while it scrolls
 *                 (`useScrollTabStop`), so a keyboard reaches the rest. One component for every
 *                 list box (round 16, Q5: moved here from apps/web so a game can use it): the fix is shared, not per game.
 *                 A head marked `data-pin="top"` inside the body stays at its top edge (./roomPanel.css).
 *                 With `floor` the panel is at least as high as that many first rows of its list (the kit's
 *                 `useLeastRows`, v0.65.0; K138, O179), for every result list alike. A column that ends with a
 *                 list (the result's "Next round": its heading, its line, then the players) is an `area`, and the
 *                 list panel at its end `rest`: the kit's `sk-list-area` and `sk-list-rest` (v0.66.2), so the parts
 *                 above the list stand whole and the list takes what is left, at least `floor` rows (O295).
 *                 A part inside the body that has a heading of its own (the placings' with "All placings", "Closest to
 *                 winning" with "All guesses") puts it in `PanelHead`: the heading is drawn in the panel's head slot above
 *                 the body, so it never scrolls with the rows, and its state stays with the part.
 * Depends on:     react, react-dom, @seasonal/kit/react (ScrollBox, useLeastRows, useScrollTabStop), ./roomPanel.css
 * Used by:        apps/web/round (RoomResult, RoundStandings), apps/web/match (WaitingArea),
 *                 games/mind-games/web/PrefsPanel
 * Spec:           docs/spec/02-game-guess-the-number.md §9
 */
import { ScrollBox, useLeastRows, useScrollTabStop } from '@seasonal/kit/react';
import {
  createContext,
  useContext,
  useState,
  type ComponentPropsWithoutRef,
  type ReactElement,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';

import '@seasonal/kit/scroll-box.css';
import './roomPanel.css';

// The slot above the body where a part's heading is drawn (`PanelHead`).
const HeadSlot = createContext<HTMLElement | null>(null);

// A heading of a part inside the body, drawn above the body in its panel; in no panel, where it stands.
export function PanelHead({ children }: { readonly children: ReactNode }): ReactElement {
  const slot = useContext(HeadSlot);
  return slot === null ? <>{children}</> : createPortal(children, slot);
}

type PanelProps = ComponentPropsWithoutRef<'div'> & {
  readonly as?: 'div' | 'section';
  // The name the box has as a region while it scrolls.
  readonly label: string;
  // A class of the scrolling body, for a caller whose styles name the body (the waiting area's players).
  readonly bodyClassName?: string;
  // The panel is never lower than this many first rows of its list: for a list in a
  // grid or a column whose height it does not set.
  readonly floor?: number | undefined;
  // Stays above the scrolling body.
  readonly head?: ReactNode;
  // The panel is an area that ends with a scrolling list (the kit's `sk-list-area`, v0.66.2): its body is the area, not a
  // scroller, and a panel inside it with `rest` is the list that takes what is left of it.
  readonly area?: boolean | undefined;
  // The panel is the list at the end of an area: its body scrolls in what the area leaves it (`sk-list-rest`), at least
  // `floor` whole rows, which the kit's scroll box keeps (`leastRows`).
  readonly rest?: boolean | undefined;
};

// The body: the area itself, or the kit's scroll box (the list that takes what an area leaves it when `rest`).
function Body(p: {
  readonly area: boolean | undefined;
  readonly rest: boolean | undefined;
  readonly floor: number | undefined;
  readonly stop: ReturnType<typeof useScrollTabStop>;
  readonly bodyClassName: string | undefined;
  readonly children: ReactNode;
}): ReactElement {
  const extra = p.bodyClassName ?? '';
  if (p.area === true) {
    return <div className={`room-panel-body sk-list-area ${extra}`}>{p.children}</div>;
  }
  return (
    <ScrollBox
      boxRef={p.stop}
      {...(p.rest === true && p.floor !== undefined ? { leastRows: p.floor } : {})}
      className={`room-panel-body ${p.rest === true ? 'sk-list-rest ' : ''}${extra}`}
    >
      {p.children}
    </ScrollBox>
  );
}

export function RoomPanel({
  label,
  bodyClassName,
  as: Tag = 'div',
  className,
  floor,
  head,
  area,
  rest,
  children,
  ...props
}: PanelProps): ReactElement {
  const stop = useScrollTabStop(undefined, label);
  const least = useLeastRows(rest === true ? undefined : floor);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  return (
    <Tag
      {...props}
      ref={least}
      className={`room-panel ${rest === true ? 'sk-list-area ' : ''}${className ?? ''}`}
      data-floor={floor === undefined || rest === true ? undefined : 'rows'}
    >
      {head}
      <div ref={setSlot} className="room-panel-head" />
      <HeadSlot.Provider value={slot}>
        <Body area={area} rest={rest} floor={floor} stop={stop} bodyClassName={bodyClassName}>
          {children}
        </Body>
      </HeadSlot.Provider>
    </Tag>
  );
}
