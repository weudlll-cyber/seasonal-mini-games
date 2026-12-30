/**
 * @file   apps/web/src/round/OthersPanel.tsx
 * @module web/round
 * @brief  The info column's Others panel: the round's other players on a desktop.
 *
 * Responsibility: in individual mode on a desktop (T260) the other players of this round, one
 *                 row each with marker, name, guesses and "solved" once they found their own
 *                 secret or "timed out" once out of the round for inactivity (O71), all from the
 *                 roster the server sends (O54: this round only), in roster order; null when the
 *                 viewer plays alone. The list scrolls in the kit's scroll box where the panel's
 *                 room is short (every player stays reachable). Each name with its Discord
 *                 steps through ./PlayerName, as in the Players panel (07 §7). A phone keeps the
 *                 one "Others" line (./OthersLine).
 * Depends on:     react, @seasonal/kit/react (ScrollBox, useScrollTabStop), @smg/contracts,
 *                 @smg/game-sdk (PlayerMark), ./PlayerMarker, ./PlayerName, ./roundText (guessCount),
 *                 ./players.css
 * Used by:        ./RoundBody, ./inactivity.test
 * Spec:           docs/spec/02-game-guess-the-number.md §12
 */
import { ScrollBox, useScrollTabStop } from '@seasonal/kit/react';
import type { RoundStateView } from '@smg/contracts';
import type { PlayerMark } from '@smg/game-sdk';
import type { ReactElement } from 'react';

import { PlayerMarker } from './PlayerMarker.js';
import { PlayerName } from './PlayerName.js';
import { guessCount } from './roundText.js';
import './players.css';

export function OthersPanel(p: {
  readonly state: RoundStateView;
  readonly viewerKey: string | null;
  readonly marks?: Readonly<Record<string, PlayerMark>> | undefined;
}): ReactElement | null {
  const { state } = p;
  const others = state.roster.filter((r) => r.playerKey !== p.viewerKey);
  const scrolls = useScrollTabStop();
  if (others.length === 0) return null;
  return (
    <section className="sk-panel round-others" aria-label="Other players">
      <h2 className="round-others-title">Other players</h2>
      {/* No list element: the rows are the grid of ./players.css. */}
      <ScrollBox boxRef={scrolls} className="round-player-list" data-testid="others-panel">
        {others.map((r) => (
          <div key={r.playerKey} className="round-player-row">
            <PlayerMarker state={state} playerKey={r.playerKey} mark={p.marks?.[r.playerKey]} />
            <PlayerName
              name={state.names[r.playerKey] ?? r.playerKey}
              steps={state.steps?.[r.playerKey]}
              kept
            />
            <span className="round-player-guesses">{guessCount(r.guesses)}</span>
            {/* The server's word that this player found their secret or is out of time (the
                roster's flags, O71). */}
            <span className="round-player-solved">
              {r.solved ? 'solved' : r.timedOut ? 'timed out' : null}
            </span>
          </div>
        ))}
      </ScrollBox>
    </section>
  );
}
