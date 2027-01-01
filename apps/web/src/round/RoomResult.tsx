/**
 * @file   apps/web/src/round/RoomResult.tsx
 * @module web/round
 * @brief  The result of a round, a normal page: the room as the ground, the stage, the lists, the next.
 *
 * Responsibility: DECISIONS O214 N5, like Mind Games' result room. The game's room (its `room`,
 *                 @smg/ui `.smg-room`) is the result's ground where the game has one. The page, top to
 *                 bottom (step B): the end in plain words with the margin or closest miss and the fairness
 *                 proof; the stage (./ResultStage: the podium of the placed players, the first three, and the game's
 *                 object large beside it); the placings, top three with "All placings" and the team line, so the
 *                 first three stand before the full list; "Closest to winning" or every guess (./ResultPieces); the
 *                 page's waiting area (`next`, "Next round", the players and their teams); the match standings with
 *                 the team result. One column as high as its content: nothing is fitted, held or scrolling inside
 *                 itself, the window scrolls and the last line is reachable above the chat's strip. Lists are plain,
 *                 with busts and thin dividers.
 * Depends on:     react, @smg-game/registry/web (types), ./ResultPieces, ./ResultParts, ./ResultTeams, ./ResultStage,
 *                 ./MatchStandings, ./playerMarks, ./resultRules, ./roomResult.css, ./roomResultTables.css
 * Used by:        ./ResultScreen
 * Spec:           docs/spec/02-game-guess-the-number.md §9
 */
import type { ReactElement } from 'react';

import { MatchStandings } from './MatchStandings.js';
import { roundMarks } from './playerMarks.js';
import { Placings } from './ResultParts.js';
import { TeamLine, Teams } from './ResultTeams.js';
import {
  closestOf,
  Guesses,
  headlineOf,
  Proof,
  ResultGamePart,
  type ResultProps,
} from './ResultPieces.js';
import { isBoardResult } from './resultRules.js';
import { ResultStage } from './ResultStage.js';
import './roomResult.css';
import './roomResultTables.css';

// A part the game draws: its object revealed, or every guess.
function partOf(p: ResultProps, which: 'reveal' | 'history'): ReactElement {
  return <ResultGamePart state={p.state} game={p.game} viewerKey={p.viewerKey} part={which} />;
}

// The first part: the end in words with the proof, the stage, the placings.
function FirstPart(p: ResultProps): ReactElement {
  const { state, game, viewerKey } = p;
  const { headline, lines } = headlineOf(state, game);
  return (
    <div className="room-result-first" data-testid="result-first">
      <header className="room-result-head">
        <div className="room-result-words">
          <h1>{headline}</h1>
          {lines}
        </div>
        {state.commitment === null ? null : <Proof state={state} />}
      </header>
      <ResultStage state={state} game={game} viewerKey={viewerKey} reveal={partOf(p, 'reveal')} />
      <section className="room-result-placings" aria-labelledby="placings-title">
        <Placings
          state={state}
          viewerKey={viewerKey}
          marks={roundMarks(state, game, viewerKey)}
          title={<h2 id="placings-title">Placings</h2>}
          foot={<TeamLine state={state} />}
        />
      </section>
    </div>
  );
}

// What follows the first part: "Closest to winning" or every guess, the waiting area, the standings and the team result.
function RoomLists(p: ResultProps): ReactElement {
  const { state, game, viewerKey } = p;
  const closest = closestOf(state, game);
  return (
    <>
      <section
        className="room-result-guesses"
        aria-label={closest === null ? 'Every guess' : 'Closest to winning'}
      >
        <Guesses state={state} closest={closest} history={partOf(p, 'history')} />
      </section>
      {p.next === undefined ? null : (
        <section className="room-result-next" aria-label="Next round">
          {p.next()}
        </section>
      )}
      {/* The standings first, then the team result under them (O226, the owner's answer of 2026-12-11). */}
      <section className="room-result-more" aria-label="Match standings and team result">
        <MatchStandings standings={p.standings} viewerKey={viewerKey} inPanel />
        <Teams state={state} />
      </section>
    </>
  );
}

export function RoomResult(p: ResultProps): ReactElement {
  const { game } = p;
  return (
    <div
      className={`round-result round-result--room smg-room ${game?.room ?? ''}`}
      data-testid="result"
      data-layout={isBoardResult(game) ? 'board' : 'list'}
      data-next={p.next === undefined ? undefined : 'true'}
    >
      <FirstPart {...p} />
      <RoomLists {...p} />
    </div>
  );
}
