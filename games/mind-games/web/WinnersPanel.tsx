/**
 * @file   games/mind-games/web/WinnersPanel.tsx
 * @module games/mind-games/web
 * @brief  The winners of the round as cheering figures with their names, in a panel above the cards.
 *
 * Responsibility: the owner's decision of 2026-11-15 (MG-N8, O99: the cards show no names, the
 *                 winners are listed above them): the title with the points ("36 winners · +1
 *                 each", ../src/words `winnersTitle`), the winners as figures with their arms up in
 *                 their winning season's colour, each with its name under it (the viewer's "You"
 *                 first, the name whole in its tooltip, cut with an ellipsis where it is long), one row,
 *                 and for those that do not fit one button "+N more" (O203, O204, @smg/ui CheerRow),
 *                 which opens every winner as a list over the page (Escape or the button closes it; the
 *                 list stays in the page while hidden). The names are no longer repeated as chips
 *                 (O204). Without a winner the panel says "Nobody wins this round." in neutral colours.
 * Depends on:     react, @smg-game/mind-games (views, words), @smg/ui (CheerRow), ./seasons
 * Used by:        ./ResultPanel
 * Spec:           docs/spec/02e-game-mind-games.md §9
 */
import { winnersTitle, type ResultView } from '@smg-game/mind-games';
import { CheerRow } from '@smg/ui';
import { useId, useState, type ReactElement } from 'react';

import { colorOf } from './seasons.js';

type Names = Readonly<Record<string, string>>;

type Winner = ResultView['players'][number];

// The winners as the cheering row draws them: their name and the colour of the season they won with.
const cheerersOf = (
  winners: readonly Winner[],
  nameOf: (key: string) => string,
  viewerKey: string | null,
) =>
  winners.map((x) => ({
    key: x.playerKey,
    name: nameOf(x.playerKey),
    color: colorOf(x.choice),
    own: x.playerKey === viewerKey,
  }));

export function WinnersPanel(p: {
  readonly r: ResultView;
  readonly names: Names;
  readonly viewerKey: string | null;
}): ReactElement {
  const winners = [
    ...p.r.players.filter((x) => x.points > 0 && x.playerKey === p.viewerKey),
    ...p.r.players.filter((x) => x.points > 0 && x.playerKey !== p.viewerKey),
  ];
  const nameOf = (key: string) => (key === p.viewerKey ? 'You' : (p.names[key] ?? key));
  const [open, setOpen] = useState(false);
  const listId = useId();
  const title = winnersTitle(p.r);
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
      {/* The winners cheer in the colour of their winning season: a jump, then arms up (@smg/ui). */}
      <CheerRow
        winners={cheerersOf(winners, nameOf, p.viewerKey)}
        onMore={() => {
          setOpen(!open);
        }}
        moreExpanded={open}
        moreControls={listId}
      />
      {/* Every winner, over the page while open. */}
      <ol id={listId} className="mg-winners-all" aria-label="Every winner" hidden={!open}>
        {winners.map((x) => (
          <li key={x.playerKey}>
            {nameOf(x.playerKey)} +{x.points}
          </li>
        ))}
      </ol>
    </section>
  );
}
