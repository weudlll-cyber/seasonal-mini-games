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
 *                 team line (the panels are @smg/ui RoomPanel: whole, or "More below" where one scrolls;
 *                 "All placings" shares the panel's heading line). Beside the placings "Closest to winning" or every guess
 *                 (./ResultPieces). At the right the page's waiting area (`next`, docked: "Next
 *                 round", the players and their teams) with the team result and the match
 *                 standings under it; without it they follow below.
 *                 A board game's object (`resultLayout: 'board'`) takes the free height instead
 *                 (./roomResult.css). Lists are plain, with busts and thin dividers. The
 *                 screen's scale (O111, O221): the fixed parts (`data-sk-fit-fixed`) are the head, the
 *                 stage and the placings. On a desktop with lists in boxes each list panel states its floor
 *                 in rows, three for the placings and one for the others (@smg/ui RoomPanel `floor`), and is
 *                 a fixed part too: it scrolls in its box above that floor, so the kit counts the floor and
 *                 never the hidden rows; a floor that moves fits the screen again (@smg/ui useFloorFits).
 *                 A desktop's result fits the grid's own height. A phone's is not fitted: it is as tall as
 *                 its parts above the chat's dock and the page scrolls on to the rest (O271).
 * Depends on:     react, @seasonal/kit/react (useDockView, useFitScale), @smg-game/registry/web (types),
 *                 ./ResultPieces, ./ResultParts, ./ResultTeams, ./ResultStage, @smg/ui (RoomPanel, useFloorFits), ./MatchStandings,
 *                 ./playerMarks, ./roomResult.css, ./roomResultTables.css, ./roomResultBoard.css, ./roomResultFit.css,
 *                 ./roomResultPhone.css, ./roomResultSide.css
 * Used by:        ./ResultScreen
 * Spec:           docs/spec/02-game-guess-the-number.md §9
 */
import { useDockView, useFitScale } from '@seasonal/kit/react';
import type { GameWeb } from '@smg-game/registry/web';
import { cloneElement, isValidElement, type ReactElement } from 'react';

import { MatchStandings } from './MatchStandings.js';
import { roundMarks } from './playerMarks.js';
import { Placings } from './ResultParts.js';
import { TeamLine, Teams } from './ResultTeams.js';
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
import { RoomPanel } from '@smg/ui';
import './roomResult.css';
import './roomResultTables.css';
import './roomResultBoard.css';
import './roomResultFit.css';
import './roomResultPhone.css';
import './roomResultSide.css';

type RoomProps = ResultProps & { readonly game: GameWeb };

// A part the game draws: its object revealed, or every guess.
function partOf(p: RoomProps, which: 'reveal' | 'history'): ReactElement {
  return <GamePart state={p.state} game={p.game} viewerKey={p.viewerKey} part={which} />;
}

// A list's floor in rows: the placings' first three places are always whole (the owner's rule of
// 2026-12-03), the other lists keep one row. All grow with the room.
const PLACES = 3;
const ONE = 1;

// A board game's result (Seasonal Target): the board stands beside the panels.
const isBoard = (game: GameWeb): boolean =>
  game.layout === 'board' || game.resultLayout === 'board';

// The first part: the end in words with the proof, the stage, the placings.
function FirstPart(p: RoomProps & { readonly lists: boolean }): ReactElement {
  const { state, game, viewerKey, lists } = p;
  const { headline, lines } = headlineOf(state, game);
  // A list game's team line stands under the scrolling rows, not in the box: in the box it makes the box scroll, and
  // the kit's strip (its least height does not count one after the last row) then hides the third place (O179). A
  // board game's column has not the room for the line as part of the panel's least height (Target's result at
  // 1280 x 630 fell to the fit floor), so there it stays in the box.
  const line = <TeamLine state={state} />;
  const underRows = !isBoard(game);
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
        floor={lists ? PLACES : undefined}
        foot={underRows ? line : undefined}
        data-sk-fit-fixed=""
      >
        <Placings
          pinned
          state={state}
          viewerKey={viewerKey}
          marks={roundMarks(state, game, viewerKey)}
          title={<h2 id="placings-title">Placings</h2>}
          foot={underRows ? undefined : line}
        />
      </RoomPanel>
    </div>
  );
}

// The panels after the first part: "Closest to winning", the waiting area, the team result and the standings.
function RoomLists(
  p: RoomProps & { readonly phone: boolean; readonly lists: boolean; readonly board: boolean },
): ReactElement {
  const { state, game, viewerKey, phone, lists } = p;
  const hasNext = p.next !== undefined;
  return (
    <>
      {/* In a box on a desktop it is never lower than its first three rows; the kit fits those. */}
      <RoomPanel
        className="room-result-guesses"
        label="Closest to winning"
        floor={lists ? ONE : undefined}
        data-sk-fit-fixed={phone || lists ? '' : undefined}
      >
        <Guesses state={state} closest={closestOf(state, game)} history={partOf(p, 'history')} />
      </RoomPanel>
      {/* One column at the right of a list game's docked result; elsewhere no box of its own. */}
      <div className="room-result-side">
        {!hasNext ? null : (
          <RoomPanel
            className="room-result-next"
            label="Next round"
            // The column ends with its players: an area, the players' list its rest, with a floor of one row of
            // figures (the kit's list area, v0.66.2, O295); the next block above it stands whole.
            area={lists}
            data-sk-fit-fixed={lists ? '' : undefined}
          >
            {lists && isValidElement<{ area?: boolean }>(p.next)
              ? cloneElement(p.next, { area: true })
              : p.next}
          </RoomPanel>
        )}
        {/* Docked it scrolls inside its box, "More below" and a keyboard stop while it does. The standings come
            first, so the viewer's pinned row sits whole at the box's foot at rest, and the team result under them
            (O226, the owner's answer of 2026-12-11 to round 16, question 2). */}
        <RoomPanel
          className="room-result-more"
          label="Match standings and team result"
          floor={lists ? ONE : undefined}
          data-sk-fit-fixed={lists ? '' : undefined}
        >
          <MatchStandings standings={p.standings} viewerKey={viewerKey} inPanel />
          <Teams state={state} />
        </RoomPanel>
      </div>
    </>
  );
}

export function RoomResult(p: RoomProps): ReactElement {
  const { state, game } = p;
  const hasNext = p.next !== undefined;
  const board = isBoard(game);
  // The grid fills the height above the chat on a desktop; its scale (O111) follows the screen.
  // A phone's result is as tall as its parts and the page scrolls: it is not fitted.
  const phone = useDockView() === 'phone';
  const fit = useFitScale<HTMLElement>(
    'mini-games',
    // The scale is found again when the chat docks (the waiting area arrives): a different grid.
    `${state.roundId}|room|${String(state.closest?.length)}|${String(hasNext)}`,
    !phone,
    AFTER_FONTS,
  );
  // A desktop keeps its lists in boxes that scroll: with the chat docked, and a board game's result (its
  // lower row holds "Closest to winning" and the standings, ./roomResultBoard.css).
  const lists = !phone && (hasNext || board);
  // The fitted root is a box round the room (./roomResultFit.css).
  return (
    <section ref={fit} className="round-result-fit" data-testid="result">
      <div
        className={`round-result round-result--room smg-room ${game.room ?? ''}`}
        data-layout={board ? 'board' : 'list'}
        data-next={hasNext ? 'true' : undefined}
      >
        <FirstPart {...p} lists={lists} />
        <RoomLists {...p} phone={phone} lists={lists} board={board} />
      </div>
    </section>
  );
}
