/**
 * @file   apps/web/src/match/MatchSummary.tsx
 * @module web/match
 * @brief  The summary of a closed or aborted match, for every player and spectator (O27).
 *
 * Responsibility: the match's game (O41), how the match ended in plain words (the host ended it; it closed after N
 *                 minutes without a round, O28; it was aborted with its reason), the number of
 *                 rounds played, each player's total points and wins in standings order (the
 *                 result screen's standings table, ../round/MatchStandings, the viewer's line
 *                 highlighted), the team standing over the match (a team match only, O34),
 *                 and a link back to Play, under the slim result bar instead of the app header
 *                 (./ResultBar, T145). One screen without a page scrollbar at 1280 × 720
 *                 and 390 × 844 for up to 12 players: on a desktop the standings on the left
 *                 and the rounds played, the teams and the link on the right; on a phone one
 *                 column; with more players than fit, only the standings scroll, inside their
 *                 own box (./summary.css). The server gives the figures; the page renders them.
 * Depends on:     react, @smg/contracts, @smg/game-sdk (formatNumber), ../lobby/games,
 *                 ../round/MatchStandings, ../round/ResultTeams (points), ../round/result.css, ../season/*,
 *                 ../shell/router, ./ResultBar, ./summary.css
 * Used by:        ./MatchPage
 * Spec:           docs/spec/02-game-guess-the-number.md §2, §12; docs/spec/03-seasonal-specials.md §5
 */
import { Panel, SeasonIcon, useFocusMode } from '@seasonal/kit/react';
import type { MatchDetailsView, MatchEndView } from '@smg/contracts';
import { formatNumber } from '@smg/game-sdk';
import type { ReactElement } from 'react';

import { useBenchSummary } from '../bench/benchScreens.js';
import { gameName, useGames } from '../lobby/games.js';
import { MatchStandings } from '../round/MatchStandings.js';
import { points } from '../round/ResultTeams.js';
import { teamName } from '../season/season.js';
import { hrefOf } from '../shell/router.js';
import { ResultBar } from './ResultBar.js';
// The result page's table, names and team list (one look for both summaries).
import '../round/result.css';
import './summary.css';

// How the match ended, in one sentence.
export function endText(status: MatchDetailsView['status'], end: MatchEndView): string {
  if (status === 'aborted') {
    return end.reason === null ? 'The match was aborted.' : `The match was aborted: ${end.reason}.`;
  }
  // A series closes itself after its last round (04 §4.8 rule 7).
  if (end.reason === 'complete') return `All ${String(end.roundsPlayed)} rounds are played.`;
  if (end.reason === 'idle') {
    const n = end.idleMinutes ?? 0;
    return `The match closed after ${String(n)} ${n === 1 ? 'minute' : 'minutes'} without a round.`;
  }
  return 'The host ended the match.';
}

// The team standing over the match, in a team match that has one (O34).
function Teams({ match }: { readonly match: MatchDetailsView }): ReactElement | null {
  if (!match.teamMatch || match.teamStandings.length === 0) return null;
  return (
    <section aria-labelledby="match-teams-title">
      <h2 id="match-teams-title">Teams over the match</h2>
      <ul className="round-teams-result match-summary-teams" data-testid="match-teams">
        {match.teamStandings.map((t) => (
          <li key={t.team}>
            <SeasonIcon season={t.team} size="1rem" /> {teamName(t.team)}:{' '}
            {points(t.points, 'point')}
          </li>
        ))}
      </ul>
    </section>
  );
}

// A phased match's rounds with what won in the game's words (02e §9, DECISIONS T333); the
// guess games' summaries have none.
function RoundWords(p: { readonly end: MatchEndView | null }): ReactElement | null {
  const rounds = p.end?.rounds;
  if (rounds === undefined || rounds.length === 0) return null;
  return (
    <ol className="match-summary-rounds" data-testid="match-round-words">
      {rounds.map((r) => (
        <li key={r.index}>
          Round {r.index}: {r.words ?? 'nobody won'}.
        </li>
      ))}
    </ol>
  );
}

export function MatchSummary({
  match,
  viewerKey,
}: {
  readonly match: MatchDetailsView;
  // The signed-in viewer's player key, to mark their line.
  readonly viewerKey: string | null;
}): ReactElement {
  const games = useGames();
  useBenchSummary(match);
  // The slim bar instead of the app header (T145): the kit's mark, set before the first paint (K326, K367).
  useFocusMode(true, true);
  const end = match.ended;
  const rounds = end?.roundsPlayed ?? 0;
  return (
    // `one-screen`: the shell gives the page exactly the screen's height (../shell/shell.css);
    // `focus-mode`: the slim bar instead of the app header (T145).
    <div className="match-summary-page one-screen focus-mode">
      <ResultBar
        title={match.title}
        game={gameName(games, match.gameId)}
        code={match.code}
        host={null}
      />
      {/* The card is the kit's `Panel` (level 1: the page's heading); its body is the grid of the summary's parts; the standings
          shrink and scroll inside their own box first, and only where even the rest does not fit (a 32 px root font on a
          320 px phone) the body scrolls, so nothing is laid over the build badge (./summary.css). */}
      <Panel className="match-summary" data-testid="match-summary" title="Match over" level={1}>
        <div className="match-summary-grid">
          {end === null ? null : (
            <p className="match-summary-end" data-testid="match-end">
              {endText(match.status, end)}
            </p>
          )}
          <div className="match-summary-standings">
            {/* Without an ended round there is no standing, and the table is left out. */}
            <MatchStandings standings={match.standings} viewerKey={viewerKey} />
          </div>
          <div className="match-summary-side">
            <p data-testid="match-rounds">
              {formatNumber(rounds)} {rounds === 1 ? 'round' : 'rounds'} played.
            </p>
            <RoundWords end={end} />
            <Teams match={match} />
            <p>
              <a className="sk-btn sk-btn--primary" href={hrefOf({ name: 'lobby' })}>
                Back to Play
              </a>
            </p>
          </div>
        </div>
      </Panel>
    </div>
  );
}
