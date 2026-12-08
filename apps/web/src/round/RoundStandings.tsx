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
 *                 scrolls inside itself when they do not fit (the kit's scroll box and its "More
 *                 below" fade), opening at its top with the first three whole (K138) and the
 *                 viewer's row stuck to its foot while it lies below (./resultOwn.css, O207). On a phone the panel is part of the page, without a
 *                 height or a scroll of its own, and starts with the viewer's own line ("You ·
 *                 place 37", T361) above every row. The full table with wins stays on the match
 *                 summary (./MatchStandings).
 * Depends on:     react, @seasonal/kit (useScrollHint, scroll-box.css),
 *                 @smg/contracts (MatchStandingView, PlayerResultView),
 *                 @smg/game-sdk (formatNumber), ./PlayerName
 * Used by:        ./ResultScreen
 * Spec:           docs/spec/02e-game-mind-games.md §9; docs/spec/02-game-guess-the-number.md §9
 */
import type { MatchStandingView, PlayerResultView } from '@smg/contracts';
import { useScrollHint } from '@seasonal/kit/react';
import { formatNumber } from '@smg/game-sdk';
import { useRef, type ReactElement } from 'react';
import '@seasonal/kit/scroll-box.css';

import { PlayerName } from './PlayerName.js';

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

export function RoundStandings(p: {
  readonly standings: readonly MatchStandingView[];
  readonly results: readonly PlayerResultView[];
  readonly viewerKey: string | null;
  // The round just ended, by its number in the match; null outside a series.
  readonly round: number | null;
}): ReactElement | null {
  // A desktop's panel opens at its top (the first three whole, K138), the viewer's row stuck to its
  // foot while it lies below (./resultOwn.css), and the kit's "More below" fade while rows are hidden.
  const box = useRef<HTMLElement>(null);
  useScrollHint(box);
  if (p.standings.length === 0) return null;
  const round = new Map(p.results.map((r) => [r.playerId, r.points]));
  const own = p.standings.find((s) => s.playerKey === p.viewerKey);
  const title = p.round === null ? 'Standings' : `Standings after round ${String(p.round)}`;
  const n = p.standings.length;
  return (
    <section
      ref={box}
      className="round-standings sk-scroll-box"
      aria-labelledby="round-standings-title"
      data-testid="round-standings"
    >
      <header className="round-standings-head">
        <h2 id="round-standings-title">{title}</h2>
        <span className="smg-muted">
          {formatNumber(n)} {n === 1 ? 'player' : 'players'}
        </span>
      </header>
      {/* The phone's own line above every row (T361); a desktop shows the row in place. */}
      {own === undefined ? null : (
        <p className="round-standings-own" data-testid="own-standing">
          <span className="round-standing-place">{formatNumber(own.rank)}</span>
          <span className="round-standing-name">You · place {formatNumber(own.rank)}</span>
          <span className="round-standing-round">{roundText(round.get(own.playerKey))}</span>
          <span className="round-standing-total">{formatNumber(own.points)}</span>
        </p>
      )}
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
    </section>
  );
}
