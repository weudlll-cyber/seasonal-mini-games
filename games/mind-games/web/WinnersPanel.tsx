/**
 * @file   games/mind-games/web/WinnersPanel.tsx
 * @module games/mind-games/web
 * @brief  The winners of the round as cheering figures with their names, in a panel above the cards.
 *
 * Responsibility: the owner's decision of 2026-11-15 (MG-N8, O99: the cards show no names, the
 *                 winners are listed above them): the title with the points ("36 winners · +1
 *                 each", ../src/words `winnersTitle`), the winners as their own figures (the kit's
 *                 player figure, laughing and jumping, O212 K2) on a disc in their winning
 *                 season's colour, each with its name under it (the viewer's "You"
 *                 first, the name whole in its tooltip, on one line with its first ten characters kept), one row,
 *                 and for those that do not fit one button "+N more" (O203, O204, @smg/ui CheerRow),
 *                 which opens every winner as a list over the page that scrolls in the kit's scroll box, each with their bust (Escape or the button closes it; the
 *                 list stays in the page while hidden). The names are no longer repeated as chips
 *                 (O204). Without a winner the panel says "Nobody wins this round." in neutral colours.
 *                 On a desktop the panel is not shown at all (O325, O247 amended): the winners are in the
 *                 headline, on the cards and in the standings. A phone shows it.
 * Depends on:     react, @seasonal/kit/react (ScrollBox, useDockView, useScrollTabStop), @smg-game/mind-games (views, words), @smg/game-sdk (Figures),
 *                 @smg/ui (Bust, CheerRow), ./seasons
 * Used by:        ./ResultPanel
 * Spec:           docs/spec/02e-game-mind-games.md §9
 */
import { ScrollBox, useDockView, useScrollTabStop } from '@seasonal/kit/react';
import { winnersTitle, type ResultView } from '@smg-game/mind-games';
import type { Figures } from '@smg/game-sdk';
import { Bust, CheerRow } from '@smg/ui';
import { useId, useState, type ReactElement } from 'react';

import { colorOf } from './seasons.js';

type Names = Readonly<Record<string, string>>;

type Winner = ResultView['players'][number];

// The winners as the cheering row draws them: their name and the colour of the season they won with.
// Each as their own figure (the kit's player figure from the round's codes, O212 K2).
const cheerersOf = (
  winners: readonly Winner[],
  nameOf: (key: string) => string,
  viewerKey: string | null,
  figures: Figures | undefined,
) =>
  winners.map((x) => ({
    key: x.playerKey,
    name: nameOf(x.playerKey),
    figure: figures?.[x.playerKey],
    color: colorOf(x.choice),
    own: x.playerKey === viewerKey,
  }));

// Every winner as a list over the page while open, scrolling in the kit's box, a Tab stop while it does.
function EveryWinner(p: {
  readonly id: string;
  readonly open: boolean;
  readonly winners: readonly Winner[];
  readonly nameOf: (key: string) => string;
  readonly figures: Figures | undefined;
}): ReactElement {
  const scrolls = useScrollTabStop();
  return (
    <ScrollBox
      as="ol"
      boxRef={scrolls}
      id={p.id}
      className="mg-winners-all"
      aria-label="Every winner"
      hidden={!p.open}
    >
      {p.winners.map((x) => (
        <li key={x.playerKey}>
          <Bust code={p.figures?.[x.playerKey]} seed={x.playerKey} />
          {p.nameOf(x.playerKey)} +{x.points}
        </li>
      ))}
    </ScrollBox>
  );
}

export function WinnersPanel(p: {
  readonly r: ResultView;
  readonly names: Names;
  readonly figures: Figures | undefined;
  readonly viewerKey: string | null;
}): ReactElement | null {
  const winners = [
    ...p.r.players.filter((x) => x.points > 0 && x.playerKey === p.viewerKey),
    ...p.r.players.filter((x) => x.points > 0 && x.playerKey !== p.viewerKey),
  ];
  const nameOf = (key: string) => (key === p.viewerKey ? 'You' : (p.names[key] ?? key));
  const [open, setOpen] = useState(false);
  const listId = useId();
  const title = winnersTitle(p.r);
  const desktop = useDockView() === 'desktop';
  // The game's own design rule (O325, the owner's decision of 2026-12-26): the table is not shown on a
  // desktop; the headline, the cards and the standings name every winner there. The phone shows it.
  if (desktop) return null;
  if (title === null) {
    return (
      <section className="mg-winners" data-none="true" data-testid="winners">
        <strong>Nobody wins this round.</strong>
      </section>
    );
  }
  return (
    <section
      className="mg-winners"
      aria-label={title}
      data-testid="winners"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          e.stopPropagation();
          setOpen(false);
        }
      }}
    >
      <strong>{title}</strong>
      {/* The winners cheer on the colour of their winning season: a jump and a laugh (@smg/ui). */}
      <CheerRow
        winners={cheerersOf(winners, nameOf, p.viewerKey, p.figures)}
        onMore={() => {
          setOpen(!open);
        }}
        moreExpanded={open}
        moreControls={listId}
      />
      <EveryWinner id={listId} open={open} winners={winners} nameOf={nameOf} figures={p.figures} />
    </section>
  );
}
