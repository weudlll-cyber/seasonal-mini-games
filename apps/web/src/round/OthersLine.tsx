/**
 * @file   apps/web/src/round/OthersLine.tsx
 * @module web/round
 * @brief  Individual mode on a phone: the other players' guess counts, one row above the list.
 *
 * Responsibility: "Others: bot-01: 8 guesses · bot-02: 5" (T150), the first count with its
 *                 unit, "timed out" beside a player out of time (O71), each name through
 *                 ./PlayerName with its Discord steps (07 §7); at most two lines high, a longer
 *                 roster scrolls in the kit's scroll box (every player stays reachable); a line
 *                 breaks between two players, never inside one, and on a short phone screen beside
 *                 a board the line has one line's room (../round.css, O141). The whole line is its
 *                 title.
 * Depends on:     react, @seasonal/kit/react (ScrollBox, useScrollTabStop), @smg/contracts,
 *                 ./PlayerName, ./roundText (guessCount)
 * Used by:        ./RoundLog
 * Spec:           docs/spec/02-game-guess-the-number.md §12
 */
import { ScrollBox, useScrollTabStop } from '@seasonal/kit/react';
import type { RoundStateView } from '@smg/contracts';
import { Fragment, type ReactElement } from 'react';

import { PlayerName } from './PlayerName.js';
import { guessCount } from './roundText.js';

// Individual mode: the other players and their guess counts, the first with its unit
// ("8 guesses", then "5"), and "timed out" for a player out of the round (O71); empty when
// the viewer plays alone.
function othersOf(state: RoundStateView, viewerKey: string | null) {
  return state.roster
    .filter((r) => r.playerKey !== viewerKey)
    .map((r, i) => ({
      key: r.playerKey,
      name: state.names[r.playerKey] ?? r.playerKey,
      count: `${i === 0 ? guessCount(r.guesses) : String(r.guesses)}${r.timedOut ? ', timed out' : ''}`,
    }));
}

// The others' line as text, "Others: bot-01: 8 guesses · bot-02: 5" (its title); null alone.
export function othersLine(state: RoundStateView, viewerKey: string | null): string | null {
  const others = othersOf(state, viewerKey);
  if (others.length === 0) return null;
  return `Others: ${others.map((o) => `${o.name}: ${o.count}`).join(' · ')}`;
}

export function OthersLine(p: {
  readonly state: RoundStateView;
  readonly viewerKey: string | null;
}): ReactElement | null {
  const title = othersLine(p.state, p.viewerKey);
  const others = othersOf(p.state, p.viewerKey);
  // Two lines high; a longer roster scrolls in the kit's box, a Tab stop while it does.
  const scrolls = useScrollTabStop();
  if (title === null) return null;
  return (
    <ScrollBox
      boxRef={scrolls}
      className="round-log-others"
      role="group"
      aria-label="Other players"
      data-testid="others-line"
      title={title}
    >
      Others:{' '}
      {/* A player is one unbreakable span, its separator in it, so a hidden player takes it along;
          the line breaks at the space between two players and never inside one (O141). */}
      {others.map((o, i) => (
        <Fragment key={o.key}>
          {i === 0 ? null : ' '}
          <span className="round-log-other">
            {i === 0 ? null : '· '}
            <PlayerName name={o.name} steps={p.state.steps?.[o.key]} />
            {`: ${o.count}`}
          </span>
        </Fragment>
      ))}
    </ScrollBox>
  );
}
