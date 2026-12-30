/**
 * @file   apps/web/src/round/RoundStandings.tsx
 * @module web/round
 * @brief  The match standings under a game's own result: a plain ranking by the match total.
 *
 * Responsibility: the owner's reference (O99): "Standings after round 3"
 *                 with the number of players beside it, then every player in the server's rank
 *                 and order (02 §9; the client ranks nothing), each row the place, the
 *                 player's bust (O212 K2), the name (one line on a
 *                 desktop, ./playerName.css, O241; on a phone whole, wrapping, O214 N4), this round's points ("+1", "0", "—"
 *                 for a player not in it) and the total; the viewer's row in amber, nothing in a
 *                 winner's colour. On a desktop the rows run in two columns in a panel that
 *                 is never lower than its head and first three places and scrolls inside itself when the rows
 *                 do not fit (@smg/ui RoomPanel `floor`: the body is the kit's scroll box),
 *                 opening at its top with the head above the scrolling body; the viewer's row
 *                 (`data-sk-own`) is the one row, held at the box's edge by the kit while it is
 *                 out of sight (no copy of it). On a phone the panel is part of the page, without
 *                 a height or a scroll of its own. The full table with wins stays on the match
 *                 summary (./MatchStandings).
 * Depends on:     react, @smg/ui (RoomPanel),
 *                 @smg/contracts (MatchStandingView, PlayerResultView),
 *                 @smg/game-sdk (formatNumber), ./PlayerName, ./resultRules
 * Used by:        ./ResultScreen
 * Spec:           docs/spec/02e-game-mind-games.md §9; docs/spec/02-game-guess-the-number.md §9
 */
import type { MatchStandingView, PlayerResultView } from '@smg/contracts';
import { formatNumber } from '@smg/game-sdk';
import type { ReactElement } from 'react';

import { PlayerName } from './PlayerName.js';
import { TOP_PLACES } from './resultRules.js';
import { RoomPanel } from '@smg/ui';

// This round's points as the reference writes them: "+1", "0", "—" when not in the round.
const pointsText = (points: number | undefined): string =>
  points === undefined ? '—' : points > 0 ? `+${formatNumber(points)}` : '0';

function Row(p: {
  readonly s: MatchStandingView;
  readonly points: number | undefined;
  readonly you: boolean;
}): ReactElement {
  return (
    <li className="round-standing" data-own={p.you} data-sk-own={p.you ? '' : undefined}>
      <span className="round-standing-place">{formatNumber(p.s.rank)}</span>
      <span className="round-standing-name" title={p.s.name}>
        {/* The viewer's own row says "You" without steps; every row has its bust (O212 K2). */}
        <PlayerName
          name={p.you ? 'You' : p.s.name}
          steps={p.you ? undefined : p.s.steps}
          figure={{ code: p.s.figure, seed: p.s.playerKey }}
          kept
        />
      </span>
      <span className="round-standing-round">{pointsText(p.points)}</span>
      <span className="round-standing-total">{formatNumber(p.s.points)}</span>
    </li>
  );
}

// The panel's head, above the scrolling body.
function Head(p: { readonly title: string; readonly count: number }): ReactElement {
  return (
    <header className="round-standings-head">
      <h2 id="round-standings-title">{p.title}</h2>
      <span className="smg-muted">
        {formatNumber(p.count)} {p.count === 1 ? 'player' : 'players'}
      </span>
    </header>
  );
}

export function RoundStandings(p: {
  readonly standings: readonly MatchStandingView[];
  readonly results: readonly PlayerResultView[];
  readonly viewerKey: string | null;
  // The round just ended, by its number in the match; null outside a series.
  readonly round: number | null;
  // In a box on a desktop: the head and the first three places are always whole (K138).
  readonly boxed: boolean;
}): ReactElement | null {
  if (p.standings.length === 0) return null;
  const round = new Map(p.results.map((r) => [r.playerId, r.points]));
  const title = p.round === null ? 'Standings' : `Standings after round ${String(p.round)}`;
  const n = p.standings.length;
  return (
    <RoomPanel
      as="section"
      className="round-standings"
      label="Standings"
      aria-labelledby="round-standings-title"
      data-testid="round-standings"
      floor={p.boxed ? TOP_PLACES : undefined}
      data-sk-fit-fixed={p.boxed ? '' : undefined}
      head={<Head title={title} count={n} />}
    >
      <ol
        className="round-standings-rows"
        aria-label={title}
        data-testid="match-standings"
        data-sk-volatile
      >
        {p.standings.map((s) => (
          <Row
            key={s.playerKey}
            s={s}
            points={round.get(s.playerKey)}
            you={s.playerKey === p.viewerKey}
          />
        ))}
      </ol>
    </RoomPanel>
  );
}
