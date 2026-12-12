/**
 * @file   apps/web/src/round/RoundStandings.tsx
 * @module web/round
 * @brief  The match standings under a game's own result: a plain ranking by the match total.
 *
 * Responsibility: the owner's reference of 2026-11-15 (MG-N8, O99): "Standings after round 3"
 *                 with the number of players beside it, then every player in the server's rank
 *                 and order (02 §9; the client ranks nothing), each row the place, the
 *                 player's bust (O212 K2), the name (cut
 *                 with an ellipsis, whole in its tooltip), this round's points ("+1", "0", "—"
 *                 for a player not in it) and the total; the viewer's row in amber, nothing in a
 *                 winner's colour. On a desktop the rows run in two columns in a panel that
 *                 scrolls inside itself when they do not fit (@smg/ui RoomPanel: the body scrolls and "More
 *                 below" is the kit's line, round 17), opening at its top with the head and the viewer's own line pinned
 *                 under it, none where the viewer's row is the first (./resultOwn.css, round 20; it was stuck to the foot
 *                 and covered a row, O207). On a phone the panel is part of the page, without a
 *                 height or a scroll of its own, and starts with the viewer's own line ("You ·
 *                 place 37", T361) above every row. The full table with wins stays on the match
 *                 summary (./MatchStandings).
 * Depends on:     react, @smg/ui (RoomPanel),
 *                 @smg/contracts (MatchStandingView, PlayerResultView),
 *                 @smg/game-sdk (formatNumber), ./PlayerName
 * Used by:        ./ResultScreen
 * Spec:           docs/spec/02e-game-mind-games.md §9; docs/spec/02-game-guess-the-number.md §9
 */
import type { MatchStandingView, PlayerResultView } from '@smg/contracts';
import { formatNumber } from '@smg/game-sdk';
import type { ReactElement } from 'react';

import { PlayerName } from './PlayerName.js';
import { RoomPanel } from '@smg/ui';

// This round's points as the reference writes them: "+1", "0", "—" when not in the round.
const roundText = (points: number | undefined): string =>
  points === undefined ? '—' : points > 0 ? `+${formatNumber(points)}` : '0';

function Row(p: {
  readonly s: MatchStandingView;
  readonly points: number | undefined;
  readonly you: boolean;
}): ReactElement {
  return (
    <li className="round-standing" data-own={p.you}>
      <span className="round-standing-place">{formatNumber(p.s.rank)}</span>
      <span className="round-standing-name" title={p.s.name}>
        {/* The viewer's own row says "You" without steps; every row has its bust (O212 K2). */}
        <PlayerName
          name={p.you ? 'You' : p.s.name}
          steps={p.you ? undefined : p.s.steps}
          figure={{ code: p.s.figure, seed: p.s.playerKey }}
        />
      </span>
      <span className="round-standing-round">{roundText(p.points)}</span>
      <span className="round-standing-total">{formatNumber(p.s.points)}</span>
    </li>
  );
}

// The head and the viewer's own line: pinned together at the box's top edge on a desktop (the way the round
// rankings pin it, above the rows, so it covers none), the phone's own line above every row (T361). A desktop
// shows no line where the viewer's row is the list's first row.
function Pin(p: {
  readonly title: string;
  readonly count: number;
  readonly own: MatchStandingView | undefined;
  readonly first: boolean;
  readonly round: number | undefined;
}): ReactElement {
  const { own } = p;
  return (
    <div className="round-standings-pin">
      <header className="round-standings-head">
        <h2 id="round-standings-title">{p.title}</h2>
        <span className="smg-muted">
          {formatNumber(p.count)} {p.count === 1 ? 'player' : 'players'}
        </span>
      </header>
      {own === undefined ? null : (
        <p
          className="round-standings-own"
          data-testid="own-standing"
          data-first={p.first ? 'true' : undefined}
        >
          <span className="round-standing-place">{formatNumber(own.rank)}</span>
          <span className="round-standing-name">You · place {formatNumber(own.rank)}</span>
          <span className="round-standing-round">{roundText(p.round)}</span>
          <span className="round-standing-total">{formatNumber(own.points)}</span>
        </p>
      )}
    </div>
  );
}

export function RoundStandings(p: {
  readonly standings: readonly MatchStandingView[];
  readonly results: readonly PlayerResultView[];
  readonly viewerKey: string | null;
  // The round just ended, by its number in the match; null outside a series.
  readonly round: number | null;
}): ReactElement | null {
  // A desktop's panel opens at its top, the head and the viewer's own line pinned (./resultOwn.css), and the kit's
  // "More below" the box's own border (@smg/ui RoomPanel).
  if (p.standings.length === 0) return null;
  const round = new Map(p.results.map((r) => [r.playerId, r.points]));
  const own = p.standings.find((s) => s.playerKey === p.viewerKey);
  const title = p.round === null ? 'Standings' : `Standings after round ${String(p.round)}`;
  const n = p.standings.length;
  return (
    <RoomPanel
      as="section"
      className="round-standings"
      label="Standings"
      aria-labelledby="round-standings-title"
      data-testid="round-standings"
    >
      <Pin
        title={title}
        count={n}
        own={own}
        first={p.standings[0] === own}
        round={own === undefined ? undefined : round.get(own.playerKey)}
      />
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
