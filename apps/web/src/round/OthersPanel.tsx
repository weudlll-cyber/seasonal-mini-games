/**
 * @file   apps/web/src/round/OthersPanel.tsx
 * @module web/round
 * @brief  The info column's Others panel: the round's other players on a desktop.
 *
 * Responsibility: in individual mode on a desktop (T260) the other players of this round, one
 *                 row each with marker, name, guesses and "solved" once they found their own
 *                 secret or "timed out" once out of the round for inactivity (O71), all from the
 *                 roster the server sends (O54: this round only), in roster order; null when the
 *                 viewer plays alone. The rows that fit whole, then "+N more", which opens the
 *                 Players panel (the kit's `useWholeItems`, O110). Each name with its Discord
 *                 steps through ./PlayerName, as in the Players panel (07 §7). A phone keeps the
 *                 one "Others" line (./OthersLine).
 * Depends on:     react, @seasonal/kit/react (useWholeItems), @smg/contracts, @smg/game-sdk
 *                 (PlayerMark), ./PlayerMarker, ./PlayerName, ./roundText (guessCount), ./players.css
 * Used by:        ./RoundBody, ./inactivity.test
 * Spec:           docs/spec/02-game-guess-the-number.md §12
 */
import { useWholeItems } from '@seasonal/kit/react';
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
  // Opens the Players panel, where every player stands (the rows past the panel's room).
  readonly onMore?: (() => void) | undefined;
}): ReactElement | null {
  const { state } = p;
  const others = state.roster.filter((r) => r.playerKey !== p.viewerKey);
  const fit = useWholeItems();
  if (others.length === 0) return null;
  return (
    <section className="sk-panel round-others" aria-label="Other players">
      <h2 className="round-others-title">Other players</h2>
      {/* Rows that show whole, then "+N more" (the kit's `useWholeItems`); no list element, as the
          count line is a button of the box. */}
      <div ref={fit} className="round-player-list" data-testid="others-panel">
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
        <button
          type="button"
          className="round-log-more round-others-more"
          onClick={p.onMore}
          data-sk-more-line="+{n} more"
        />
      </div>
    </section>
  );
}
