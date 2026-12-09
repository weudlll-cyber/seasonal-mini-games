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
 *                 team line (the panels are ./RoomPanel: whole, or "More below" where one scrolls;
 *                 "All placings" shares the panel's heading line). Beside the placings "Closest to winning" or every guess
 *                 (./ResultPieces). At the right the page's waiting area (`next`, docked: "Next
 *                 round", the players and their teams) with the team result and the match
 *                 standings under it; without it they follow below.
 *                 A board game's object (`resultLayout: 'board'`) takes the free height instead
 *                 (./roomResult.css). Lists are plain, with busts and thin dividers. The
 *                 screen's scale (O111): the first part's head, stage and placings (and, on a
 *                 phone, "Closest to winning") are its fixed parts (`data-sk-fit-fixed`; the first
 *                 part has no box of its own on a desktop), the lists scroll in their boxes. They fit the grid's own
 *                 height on a desktop, and on a phone the area that scrolls around it; a board
 *                 game's first part is that area's height there already (the board gives way).
 * Depends on:     react, @seasonal/kit/react (useFitScale), @smg-game/registry/web (types),
 *                 ../useMediaQuery,
 *                 ./ResultPieces, ./ResultParts, ./ResultStage, ./RoomPanel, ./MatchStandings,
 *                 ./playerMarks, ./roomResult.css, ./roomResultFit.css, ./roomResultPhone.css, ./roomResultSide.css
 * Used by:        ./ResultScreen
 * Spec:           docs/spec/02-game-guess-the-number.md §9
 */
import { useFitScale } from '@seasonal/kit/react';
import type { GameWeb } from '@smg-game/registry/web';
import type { ReactElement } from 'react';

import { PHONE, useMediaQuery } from '../useMediaQuery.js';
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
import { RoomPanel } from './RoomPanel.js';
import './roomResult.css';
import './roomResultFit.css';
import './roomResultPhone.css';
import './roomResultSide.css';

type RoomProps = ResultProps & { readonly game: GameWeb };

// A part the game draws: its object revealed, or every guess.
function partOf(p: RoomProps, which: 'reveal' | 'history'): ReactElement {
  return <GamePart state={p.state} game={p.game} viewerKey={p.viewerKey} part={which} />;
}

// The first part: the end in words with the proof, the stage, the placings.
function FirstPart(p: RoomProps): ReactElement {
  const { state, game, viewerKey } = p;
  const { headline, lines } = headlineOf(state, game);
  return (
    <div className="room-result-first" data-testid="result-first">
      <header className="room-result-head" data-sk-fit-fixed="">
        <div className="room-result-words">
          <h1>{headline}</h1>
          {lines}
        </div>
        {state.commitment === null ? null : <Proof state={state} />}
      </header>
      <ResultStage state={state} game={game} viewerKey={viewerKey} reveal={partOf(p, 'reveal')} />
      <RoomPanel
        as="section"
        className="room-result-placings"
        label="Placings"
        aria-labelledby="placings-title"
        data-sk-fit-fixed=""
      >
        <Placings
          state={state}
          viewerKey={viewerKey}
          marks={roundMarks(state, game, viewerKey)}
          title={<h2 id="placings-title">Placings</h2>}
          foot={<TeamLine state={state} />}
        />
      </RoomPanel>
    </div>
  );
}

export function RoomResult(p: RoomProps): ReactElement {
  const { state, game, viewerKey } = p;
  const board = game.layout === 'board' || game.resultLayout === 'board';
  // The grid fills the height above the chat on a desktop; its scale (O111) follows the screen.
  // A phone's list result grows with its parts: they fit the area that scrolls around it.
  const phone = useMediaQuery(PHONE);
  const fit = useFitScale<HTMLElement>(
    'mini-games',
    // The scale is found again when the chat docks (the waiting area arrives): a different grid.
    `${state.roundId}|room|${String(state.closest?.length)}|${String(p.next !== undefined)}`,
    board || !phone,
    // A board game's result is as tall as its content (the page scrolls round it), and so is a phone's
    // (it grows with its parts in the area that scrolls): neither has room to grow into, so each stays
    // at 1 at most (kit K158, a finding; sweep run 48298644396: at 1.5 a phone's closest list and head
    // were outside the tokens and overlapped the side panel).
    { ...AFTER_FONTS, grow: !board && !phone },
  );
  // The fitted root is a box of the window's pixels, the room inside it the page's (./roomResultFit.css).
  return (
    <section ref={fit} className="round-result-fit" data-testid="result">
      <div
        className={`round-result round-result--room smg-room ${game.room ?? ''}`}
        data-layout={board ? 'board' : 'list'}
        data-next={p.next === undefined ? undefined : 'true'}
      >
        <FirstPart {...p} />
        {/* A fixed part of the scale on a phone only: on a desktop the list scrolls in its box by design. */}
        <RoomPanel
          className="room-result-guesses"
          label="Closest to winning"
          data-sk-fit-fixed={phone ? '' : undefined}
        >
          <Guesses state={state} closest={closestOf(state, game)} history={partOf(p, 'history')} />
        </RoomPanel>
        {p.next === undefined ? null : (
          <RoomPanel className="room-result-next" label="Next round">
            {p.next}
          </RoomPanel>
        )}
        {/* Docked it scrolls inside its box, "More below" and a keyboard stop while it does. */}
        <RoomPanel className="room-result-more" label="Team result and match standings">
          <Teams state={state} />
          <MatchStandings standings={p.standings} viewerKey={viewerKey} />
        </RoomPanel>
      </div>
    </section>
  );
}
