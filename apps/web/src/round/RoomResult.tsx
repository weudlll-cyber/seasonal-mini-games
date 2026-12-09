/**
 * @file   apps/web/src/round/RoomResult.tsx
 * @module web/round
 * @brief  The result of a game with a room: the room as the ground, the stage, the lists, the next.
 *
 * Responsibility: DECISIONS O214 N5, like Mind Games' result room. The game's room (its `room`,
 *                 @smg/ui `.smg-room`) is the result's ground. Its first part: the end in plain
 *                 words with the margin or closest miss and the fairness proof; across the top
 *                 the stage (./ResultStage: the podium of the placed players and the game's object
 *                 large beside it); under it the placings, top three with "All placings" and the
 *                 team line. Beside the placings "Closest to winning" or every guess
 *                 (./ResultPieces). At the right the page's waiting area (`next`, docked: "Next
 *                 round", the players and their teams) with the team result and the match
 *                 standings under it; without it they follow below.
 *                 A board game's object (`resultLayout: 'board'`) takes the free height instead
 *                 (./roomResult.css). Lists are plain, with busts and thin dividers. The
 *                 screen's scale (O111): the first part and "Closest to winning" are its fixed
 *                 parts (`data-sk-fit-fixed`), what follows scrolls.
 * Depends on:     react, @seasonal/kit/react (useFitScale), @smg-game/registry/web (types),
 *                 ./ResultPieces, ./ResultParts, ./ResultStage, ./MatchStandings, ./playerMarks,
 *                 ./roomResult.css
 * Used by:        ./ResultScreen
 * Spec:           docs/spec/02-game-guess-the-number.md §9
 */
import { useFitScale } from '@seasonal/kit/react';
import type { GameWeb } from '@smg-game/registry/web';
import type { ReactElement } from 'react';

import { MatchStandings } from './MatchStandings.js';
import { roundMarks } from './playerMarks.js';
import { Placings, TeamLine, Teams } from './ResultParts.js';
import {
  AFTER_FONTS,
  closestOf,
  GamePart,
  Guesses,
  headlineOf,
  Proof,
  type ResultProps,
} from './ResultPieces.js';
import { ResultStage } from './ResultStage.js';
import './roomResult.css';

export function RoomResult(p: ResultProps & { readonly game: GameWeb }): ReactElement {
  const { state, game, viewerKey } = p;
  const part = (which: 'reveal' | 'history') => (
    <GamePart state={state} game={game} viewerKey={viewerKey} part={which} />
  );
  const { headline, lines } = headlineOf(state, game);
  const board = game.layout === 'board' || game.resultLayout === 'board';
  // The grid fills the height above the chat on a desktop; its scale (O111) follows the screen.
  const fit = useFitScale<HTMLElement>(
    'mini-games',
    `${state.roundId}|room|${String(state.closest?.length)}`,
    true,
    AFTER_FONTS,
  );
  return (
    <section
      ref={fit}
      className={`round-result round-result--room smg-room ${game.room ?? ''}`}
      data-testid="result"
      data-layout={board ? 'board' : 'list'}
      data-next={p.next === undefined ? undefined : 'true'}
    >
      <div className="room-result-first" data-testid="result-first" data-sk-fit-fixed="">
        <header className="room-result-head">
          <div className="room-result-words">
            <h1>{headline}</h1>
            {lines}
          </div>
          {state.commitment === null ? null : <Proof state={state} />}
        </header>
        <ResultStage state={state} game={game} viewerKey={viewerKey} reveal={part('reveal')} />
        <section className="room-result-placings" aria-labelledby="placings-title">
          <h2 id="placings-title">Placings</h2>
          <Placings
            state={state}
            viewerKey={viewerKey}
            marks={roundMarks(state, game, viewerKey)}
            foot={<TeamLine state={state} />}
          />
        </section>
      </div>
      <div className="room-result-guesses" data-sk-fit-fixed="">
        <Guesses state={state} closest={closestOf(state, game)} history={part('history')} />
      </div>
      {p.next === undefined ? null : <div className="room-result-next">{p.next}</div>}
      {/* Docked it scrolls inside its box: a keyboard reaches it (axe scrollable-region-focusable). */}
      <div
        className="room-result-more"
        role="region"
        aria-label="Team result and match standings"
        tabIndex={0}
      >
        <Teams state={state} />
        <MatchStandings standings={p.standings} viewerKey={viewerKey} />
      </div>
    </section>
  );
}
