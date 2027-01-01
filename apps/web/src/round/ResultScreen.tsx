/**
 * @file   apps/web/src/round/ResultScreen.tsx
 * @module web/round
 * @brief  The result of a round, a normal page that scrolls as a whole (step B).
 *
 * Responsibility: two layouts. A game that draws its own first part (`ownResult`, O97, T352, Mind Games) gets its
 *                 reveal (a headline row, the winners, the cards) with every line behind a disclosure at the right,
 *                 the page's next-round box (`next`) and the match standings (./RoundStandings) under it, in one
 *                 column (MG-N8). Every other game stands in the result room (./RoomResult, O214 N5), with or without
 *                 a room of its own as its ground. Neither is fitted, held or scrolling inside itself: the window
 *                 scrolls and the last line is reachable above the chat's strip.
 *                 The own result (`result-own` of the bench) is not dead code: it is the screen
 *                 that stays as the fallback of a host-less series, one that is stuck without a host
 *                 (apps/server/src/match/series.ts:141, :171), and for the few milliseconds before the next round.
 * Depends on:     react, ./ResultPieces, ./RoomResult, ./RoundStandings, ./result.css, ./resultOwn.css,
 *                 ./resultLines.css
 * Used by:        ./RoundScreen
 * Spec:           docs/spec/02-game-guess-the-number.md §8, §9, §10; docs/spec/03-seasonal-specials.md §5
 */
import type { GameWeb } from '@smg-game/registry/web';
import type { ReactElement } from 'react';

import { ResultGamePart, type ResultProps } from './ResultPieces.js';
import { RoomResult } from './RoomResult.js';
import { RoundStandings } from './RoundStandings.js';
import './result.css';
import './resultOwn.css';
import './resultLines.css';

// A game that draws its whole first part (`ownResult`, T352): one column on a normal page (step B), in the page's order: the
// game's reveal (its headline row, the winners, the cards, and "Round history" at the headline's right), the page's
// next-round box, the standings. Nothing is fitted or scrolls of its own; the window scrolls.
function OwnResult(p: ResultProps & { readonly game: GameWeb }): ReactElement {
  const { state } = p;
  const part = (which: 'reveal' | 'history') => (
    <ResultGamePart state={state} game={p.game} viewerKey={p.viewerKey} part={which} />
  );
  return (
    <section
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
      {p.next?.()}
      <RoundStandings
        standings={p.standings}
        results={state.results ?? []}
        viewerKey={p.viewerKey}
        round={p.roundNo ?? null}
      />
    </section>
  );
}

// The platform's result (T145): a game with its own first part draws it (above); every other game stands in the
// result room (./RoomResult), whether or not it has a room of its own to show as the ground.
export function ResultScreen(props: ResultProps): ReactElement {
  const { game } = props;
  if (game?.ownResult === true) return <OwnResult {...props} game={game} />;
  return <RoomResult {...props} game={game} />;
}
