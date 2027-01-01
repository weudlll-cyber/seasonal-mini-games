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
 *                 winner's colour. The panel is the kit's `Panel` on a normal page (step B): every row shows, the
 *                 window scrolls. The full table with wins stays on the match summary (./MatchStandings).
 * Depends on:     react, @seasonal/kit/react (Panel),
 *                 @smg/contracts (MatchStandingView, PlayerResultView),
 *                 @smg/game-sdk (formatNumber), ./PlayerName
 * Used by:        ./ResultScreen
 * Spec:           docs/spec/02e-game-mind-games.md §9; docs/spec/02-game-guess-the-number.md §9
 */
import type { MatchStandingView, PlayerResultView } from '@smg/contracts';
import { Panel } from '@seasonal/kit/react';
import { formatNumber } from '@smg/game-sdk';
import type { ReactElement } from 'react';

import { PlayerName } from './PlayerName.js';

// This round's points as the reference writes them: "+1", "0", "—" when not in the round.
const pointsText = (points: number | undefined): string =>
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
          kept
        />
      </span>
      <span className="round-standing-round">{pointsText(p.points)}</span>
      <span className="round-standing-total">{formatNumber(p.s.points)}</span>
    </li>
  );
}

export function RoundStandings(p: {
  readonly standings: readonly MatchStandingView[];
  readonly results: readonly PlayerResultView[];
  readonly viewerKey: string | null;
  // The round just ended, by its number in the match; null outside a series.
  readonly round: number | null;
}): ReactElement | null {
  if (p.standings.length === 0) return null;
  const round = new Map(p.results.map((r) => [r.playerId, r.points]));
  const title = p.round === null ? 'Standings' : `Standings after round ${String(p.round)}`;
  const n = p.standings.length;
  return (
    <Panel
      className="round-standings"
      title={title}
      level={2}
      titleId="round-standings-title"
      aside={
        <span className="smg-muted">
          {formatNumber(n)} {n === 1 ? 'player' : 'players'}
        </span>
      }
      data-testid="round-standings"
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
    </Panel>
  );
}
