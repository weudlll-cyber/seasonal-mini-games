/**
 * @file   apps/web/src/round/ResultScreen.tsx
 * @module web/round
 * @brief  The result of a round: its first screen, then the team result and the standings.
 *
 * Responsibility: three layouts. A game with a room (Guess The Number, Safecracker, Bomb
 *                 Defusal, Seasonal Target) stands in it (./RoomResult, O214 N5). A game that
 *                 draws its own first part (`ownResult`, O97, T352, Mind Games) gets its reveal
 *                 (a headline row, the winners, the cards) with every line behind a disclosure
 *                 at the right, the match standings (./RoundStandings) under it and the page's
 *                 next-round box (`next`) beside them (MG-N8). Otherwise the kit's ResultFrame
 *                 draws the screen (T424): its first part fits one screen (T145, the slim bar
 *                 above it, ../match/ResultBar): the end in plain words, the margin or the closest
 *                 miss (O22, T145), the fairness proof, the game's reveal, the top three placings
 *                 with "All placings" and one team line; its middle "Closest to winning" or every
 *                 guess (O110, fitted with the first part, O111); then the team result and the
 *                 match standings (O54).
 *                 The own result (`result-own` of the bench) is not dead code: it is the screen
 *                 that stays as the fallback of a host-less series, one that is stuck without a host
 *                 (apps/server/src/match/series.ts:141, :171), and for the few milliseconds before the next round.
 * Depends on:     react, @seasonal/kit/react (ResultFrame, useFitScale), ./ResultPieces,
 *                 ./MatchStandings, ./ResultParts, ./ResultTeams, ./RoomResult, ./RoundStandings, ./playerMarks,
 *                 ./resultRules, ./result.css, ./resultBoard.css, ./resultOwn.css, ./resultOwnPhone.css,
 *                 ./resultLines.css, ./resultClosest.css
 * Used by:        ./RoundScreen
 * Spec:           docs/spec/02-game-guess-the-number.md §8, §9, §10; docs/spec/03-seasonal-specials.md §5
 */
import { ResultFrame, useDockView, useFitScale } from '@seasonal/kit/react';
import type { GameWeb } from '@smg-game/registry/web';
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
import { RoomResult } from './RoomResult.js';
import { RoundStandings } from './RoundStandings.js';
import './result.css';
import './resultBoard.css';
import './resultOwn.css';
import './resultOwnPhone.css';
import './resultLines.css';
import './resultClosest.css';

// A game that draws its whole first part (`ownResult`, T352): one grid (./resultOwn.css, the
// reference of MG-N8). The game's reveal is no box of its own: its first child, the headline
// row, spans the left column with "Round history" in the right column's head cell (O186); its next two (the winners, the cards)
// and the standings make the left column; the page's next-round box is the right column.
function OwnResult(p: ResultProps & { readonly game: GameWeb }): ReactElement {
  const { state } = p;
  const part = (which: 'reveal' | 'history') => (
    <ResultGamePart state={state} game={p.game} viewerKey={p.viewerKey} part={which} />
  );
  // The grid fills the height above the chat. On a desktop its fixed parts are a hidden box, the
  // rows of the game's reveal (the headline, the winners, the cards), and the standings at their floor in
  // rows (@smg/ui RoomPanel); the standings and the next-round box scroll in their boxes, so the kit
  // never counts their hidden rows (O221). On a phone the next-round box is the fixed part (./NextRound).
  const phone = useDockView() === 'phone';
  const fit = useFitScale<HTMLElement>(`${state.roundId}|own`, true);
  return (
    <section
      ref={fit}
      className="round-result round-result--own"
      data-testid="result"
      data-layout={p.game.layout}
    >
      <div className="round-result-first" data-testid="result-first">
        {part('reveal')}
        <details className="round-result-lines" data-testid="result-history">
          <summary className="sk-btn">Round history</summary>
          <div className="round-result-lines-body">{part('history')}</div>
        </details>
      </div>
      <div className="round-own-standings">
        <RoundStandings
          standings={p.standings}
          results={state.results ?? []}
          viewerKey={p.viewerKey}
          round={p.roundNo ?? null}
          boxed={!phone}
        />
      </div>
      {p.next?.(false)}
      {phone ? null : <span className="round-own-rows" data-sk-fit-fixed="" aria-hidden="true" />}
    </section>
  );
}

// The platform's result (T145) in the kit's `ResultFrame`, for a game without a room: the first
// part one screen high (the end, the margin, the proof, the game's reveal, the top placings and
// the team line), "Closest to winning" or the full history as its middle card, fitted with the
// first part (O110, O111), and the team result and the standings after it.
export function ResultScreen(props: ResultProps): ReactElement {
  const { state, game, viewerKey, standings } = props;
  if (game?.ownResult === true) return <OwnResult {...props} game={game} />;
  if (game?.room !== undefined) return <RoomResult {...props} game={game} />;
  const part = (which: 'reveal' | 'history') => (
    <ResultGamePart state={state} game={game} viewerKey={viewerKey} part={which} />
  );
  const closest = closestOf(state, game);
  const { headline, lines } = headlineOf(state, game);
  return (
    <ResultFrame
      headline={headline}
      lines={lines}
      proof={state.commitment === null ? undefined : <Proof state={state} />}
      reveal={part('reveal')}
      // Every part without the kit's card around it (O213 M2, K144).
      frameless
      placings={
        <Placings
          state={state}
          viewerKey={viewerKey}
          marks={roundMarks(state, game, viewerKey)}
          foot={<TeamLine state={state} />}
        />
      }
      middle={<Guesses state={state} closest={closest} history={part('history')} />}
      more={
        <>
          {props.next?.(false)}
          <Teams state={state} />
          <MatchStandings standings={standings} viewerKey={viewerKey} />
        </>
      }
      // A board game's grid gets the free height of the first part (./resultBoard.css).
      layout={isBoardResult(game) ? 'board' : 'list'}
      // A game with "Closest to winning" fits its first part and that card to the screen.
      fitted={closest !== null}
      signature={`${state.roundId}|${String(state.closest?.length)}`}
    />
  );
}
