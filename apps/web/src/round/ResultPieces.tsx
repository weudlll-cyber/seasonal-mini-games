/**
 * @file   apps/web/src/round/ResultPieces.tsx
 * @module web/round
 * @brief  The parts every result layout shares: the proof, the game's part, the headline, guesses.
 *
 * Responsibility: the fairness proof's disclosure (the commitment published at creation, the
 *                 seed revealed now, the link to the round's verification page, 02 §9, §10;
 *                 03 §5); one of the game's two parts of the result (T150); the end in plain
 *                 words with the margin or the game's closest miss (O22); "Closest to winning"
 *                 for a game that names best guesses (O110), else every guess in full (T150).
 *                 Used by the kit's frame (./ResultScreen) and the result room (./RoomResult).
 * Depends on:     react, @smg-game/registry/web (types), @smg/contracts, ../shell/router,
 *                 ./ClosestToWinning, ./playerMarks, ./RoundSide, ./roundText
 * Used by:        ./ResultScreen, ./RoomResult
 * Spec:           docs/spec/02-game-guess-the-number.md §8, §9, §10; docs/spec/03-seasonal-specials.md §5
 */
import type { GameWeb } from '@smg-game/registry/web';
import type { MatchStandingView, RoundStateView } from '@smg/contracts';
import type { ReactElement, ReactNode } from 'react';

import { hrefOf } from '../shell/router.js';
import { ClosestToWinning } from './ClosestToWinning.js';
import { roundMarks } from './playerMarks.js';
import { colorsOf } from './RoundSide.js';
import { endHeadline, marginText } from './roundText.js';

// The kit fits again once web fonts have loaded (T404; a WebKit wrap that ran 32 px over), and never
// grows: a larger window grows the whole page as one picture by the page zoom (O218 1b; the kit's fit
// cannot grow the bar and the docked parts, kit finding K-11).
export const AFTER_FONTS = { afterFonts: true, grow: false } as const;

export interface ResultProps {
  readonly state: RoundStateView;
  readonly game: GameWeb | null;
  readonly viewerKey: string | null;
  readonly standings: readonly MatchStandingView[];
  // The page's box for the next round, at the result's right (the docked page, O97), if any.
  readonly next?: ReactNode;
  // The round just ended, by its number in the match (a series'), for the standings' title.
  readonly roundNo?: number | null;
}

// The fairness proof's disclosure: only a round with a commitment has one (the caller checks).
export function Proof({ state }: { readonly state: RoundStateView }): ReactElement {
  return (
    <details className="round-proof" data-testid="proof">
      <summary>Fairness proof</summary>
      <p>
        Before the round, the server published <code>sha256(seed)</code> ={' '}
        <code className="round-hex">{state.commitment}</code>.
      </p>
      {state.seed == null ? null : (
        <p>
          The seed is <code className="round-hex">{state.seed}</code>. Hash it to check the
          commitment; the seed gives every secret of the round.{' '}
          <a href={hrefOf({ name: 'verify', roundId: state.roundId })}>Verify this round</a>
        </p>
      )}
    </details>
  );
}

// One of the game's two parts of the result (T150), or nothing without the game's screens.
export function GamePart(p: {
  readonly state: RoundStateView;
  readonly game: GameWeb | null;
  readonly viewerKey: string | null;
  readonly part: 'reveal' | 'history';
}): ReactElement | null {
  if (p.game === null) return null;
  const { state } = p;
  return (
    <p.game.Result
      view={state.game}
      names={state.names}
      colors={colorsOf(state)}
      // Each round player's figure code for the game's cheering winners and lists (O212 K2).
      figures={state.figures}
      viewerKey={p.viewerKey}
      // A game with player tags: the round's marks on its grid too (O62, T211).
      marks={roundMarks(state, p.game, p.viewerKey)}
      part={p.part}
    />
  );
}

// The end in plain words (the headline), and under it the margin or, without one, the game's
// closest miss or guess (O22; none in a game with "Closest to winning", whose rows say it, O111).
export function headlineOf(state: RoundStateView, game: GameWeb | null) {
  // The game's words for finding its secret, where it has its own (O137).
  const found = game?.text.found;
  const margin = marginText(state, found);
  const miss =
    margin === null
      ? (game?.text.runnerUp?.(state.game, state.names, state.winner !== null) ?? null)
      : null;
  return {
    headline: endHeadline(state, found),
    lines: (
      <>
        {margin === null ? null : <p data-testid="margin">{margin}</p>}
        {miss === null ? null : <p data-testid="closest-miss">{miss}</p>}
      </>
    ),
  };
}

// The game names best guesses (O110): "Closest to winning" stands for the full history.
export function closestOf(state: RoundStateView, game: GameWeb | null): GameWeb | null {
  return game?.text.best !== undefined && state.closest !== undefined ? game : null;
}

// "Closest to winning" for a game that names best guesses (O110), with every guess behind "All
// guesses"; else every guess in full (T150).
export function Guesses(p: {
  readonly state: RoundStateView;
  readonly closest: GameWeb | null;
  readonly history: ReactElement;
}): ReactElement {
  if (p.closest !== null) {
    return <ClosestToWinning state={p.state} game={p.closest} history={p.history} />;
  }
  return (
    <section className="round-result-all" aria-label="Every guess" data-testid="result-history">
      {p.history}
    </section>
  );
}
