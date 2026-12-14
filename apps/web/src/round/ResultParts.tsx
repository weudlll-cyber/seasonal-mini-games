/**
 * @file   apps/web/src/round/ResultParts.tsx
 * @module web/round
 * @brief  The result's placings (the top three, "All placings"), its team line and team result.
 *
 * Responsibility: the placings table in place order as the server gave the places, every
 *                 player without a place after them, more guesses first (the viewer by place
 *                 like everyone else, never first for being the viewer, T145; a player out of
 *                 time "timed out", O71), the top three until "All placings (N)" shows every
 *                 one (the viewer's own row after them for a low phone window to show, O210 F4; in
 *                 the result room the button shares the heading's line, round 11);
 *                 a name with the player's bust before it (O212 K2), whole, a long one
 *                 wrapping (O214 N4), "(you)" beside it never
 *                 cut; one team line in the first part, after the button (on its line with
 *                 "Closest to winning", O110) ("Team Spring wins the round (+1 team
 *                 point)", "No team wins this round."); the team result below, each team's
 *                 team points named as such, so they read apart from player points. A phased
 *                 round's table has only Player and Points, its winners first, then the rest,
 *                 each in name order: nobody is placed, and no count of a player's choices is
 *                 shown, which would show their switches (02e §9, T343).
 *                 Moved out of ./ResultScreen to keep each file under the size limit.
 * Depends on:     react, @smg/contracts, @smg/game-sdk (formatNumber), @seasonal/kit/react (useDockView), @smg/ui (highlight),
 *                 ../season/*, ./PlayerName
 * Used by:        ./ResultScreen
 * Spec:           docs/spec/02-game-guess-the-number.md §9; docs/spec/03-seasonal-specials.md §5
 */
import { SeasonIcon, useDockView } from '@seasonal/kit/react';
import type { RoundStateView } from '@smg/contracts';
import { compareNames, formatNumber, type PlayerMark } from '@smg/game-sdk';
import { useHighlightRow } from '@smg/ui';
import { useState, type ReactElement, type ReactNode } from 'react';

import { teamName } from '../season/season.js';
import { figureOf, PlayerName } from './PlayerName.js';

// The first part's placings: the top three.
const TOP = 3;

type Result = NonNullable<RoundStateView['results']>[number];

// A heading a phone shows short ("#" for "Place", "Gs" for "Guesses", "Pts" for "Points", `round-short`,
// ./result.css), the long one for a screen reader there; elsewhere the long one only.
function Shortened(p: { readonly long: string; readonly short: string }): ReactElement {
  return (
    <>
      <span className="round-long">{p.long}</span>
      <span className="round-short" aria-hidden="true">
        {p.short}
      </span>
    </>
  );
}

// The place, or "timed out" for a player out of the round for inactivity (O71), or "–" for a
// player who took part (its words for a screen reader, T211); "not solved" in individual mode.
function PlaceCell(p: { readonly state: RoundStateView; readonly r: Result }) {
  if (p.r.place !== null) return <>{formatNumber(p.r.place)}</>;
  if (p.r.timedOut) return <>timed out</>;
  if (p.state.secretMode !== 'shared') return <>not solved</>;
  // The words as text for a screen reader (an aria-label on a plain span is not allowed,
  // axe's aria-prohibited-attr), the dash for the eye, the words again as its tooltip.
  return (
    <span title="took part">
      <span className="sk-visually-hidden">took part</span>
      <span aria-hidden="true">–</span>
    </span>
  );
}

// By the server's place; the players without one after them, more guesses first (a stable
// sort: equal ones keep the server's order).
const byPlace = (results: readonly Result[]): Result[] =>
  [...results].sort(
    (a, b) => (a.place ?? Infinity) - (b.place ?? Infinity) || b.guesses - a.guesses,
  );

// A phased round's rows: its winners first, then the rest, each in display-name order (T343),
// numeric-aware as everywhere (O102: "bot-9" before "bot-10").
const byWin = (results: readonly Result[], names: Readonly<Record<string, string>>) => {
  const name = (r: Result) => names[r.playerId] ?? r.playerId;
  return [...results].sort(
    (a, b) => Number(b.won === true) - Number(a.won === true) || compareNames(name(a), name(b)),
  );
};

const points = (n: number, what: string): string =>
  `${formatNumber(n)} ${what}${n === 1 ? '' : 's'}`;

// The viewer's own row carries a class and `data-own-row`. Where the table's head is pinned to its box's top edge (the
// docked room, @smg/ui RoomPanel) the head also holds the viewer's row once more, `round-pinned` and `data-own-pin`
// (round 20: the way the round rankings pin it, above the rows, so it covers none): ./roomResultSide.css shows it
// only there and only while the row in the list is out of sight (@smg/ui useOwnPin), and a screen reader hears one
// row: the copy is hidden from it.
export const rowAttrs = (you: boolean, pinned = false) =>
  pinned
    ? { className: 'round-you round-pinned', 'aria-hidden': true as const, 'data-own-pin': '' }
    : { className: you ? 'round-you' : undefined, 'data-own-row': you ? '' : undefined };

// One placing: the place, the team's icon, the name (cut at its end), "(you)" apart from it.
// When teams play the icon has a slot of its own, so the names line up also beside a player
// without a team (T202).
function PlacingRow(p: {
  readonly state: RoundStateView;
  readonly r: Result;
  readonly you: boolean;
  readonly marks: Readonly<Record<string, PlayerMark>> | undefined;
  readonly phone: boolean;
  // The head's pinned copy of the viewer's row (`rowAttrs`).
  readonly pinned?: boolean;
  readonly short?: boolean | undefined;
}): ReactElement {
  const { r } = p;
  // A game with player tags: the row takes part in the grid's highlight (T211). It shows no
  // marker: the name says who it is, and the room goes to the name.
  const row = useHighlightRow(p.marks?.[r.playerId] === undefined ? null : r.playerId, p.phone);
  const phased = p.state.plan !== undefined;
  return (
    <tr {...rowAttrs(p.you, p.pinned)} {...row}>
      {phased ? null : (
        <td>
          <PlaceCell state={p.state} r={r} />
        </td>
      )}
      <td>
        <span className="round-player">
          {p.state.teamsOn ? (
            <span className="round-team-slot">
              {r.team === null ? null : <SeasonIcon season={r.team} size="1rem" />}
            </span>
          ) : null}{' '}
          <PlayerName
            name={p.state.names[r.playerId] ?? r.playerId}
            steps={p.state.steps?.[r.playerId]}
            figure={figureOf(p.state.figures, r.playerId)}
            short={p.short}
          />
          {p.you ? <span className="round-you-mark"> (you)</span> : null}
        </span>
      </td>
      {phased ? null : <td>{formatNumber(r.guesses)}</td>}
      <td>{formatNumber(r.points)}</td>
    </tr>
  );
}

// The table's head: a phased round's without Place and Guesses (T343); the viewer's pinned copy after it.
function PlacingsHead({
  phased,
  children,
}: {
  readonly phased: boolean;
  readonly children?: ReactNode;
}): ReactElement {
  return (
    <thead data-pin="top">
      <tr>
        {phased ? null : (
          <th scope="col" className="round-col-place">
            <Shortened long="Place" short="#" />
          </th>
        )}
        <th scope="col">Player</th>
        {phased ? null : (
          <th scope="col" className="round-col-num">
            <Shortened long="Guesses" short="Gs" />
          </th>
        )}
        <th scope="col" className="round-col-num">
          <Shortened long="Points" short="Pts" />
        </th>
      </tr>
      {children}
    </thead>
  );
}

interface PlacingsProps {
  readonly state: RoundStateView;
  readonly viewerKey: string | null;
  // A game with player tags: every player's marker and tag (O62).
  readonly marks?: Readonly<Record<string, PlayerMark>> | undefined;
  // After "All placings", on its line where the result has room (the team line, O110).
  readonly foot?: ReactNode;
  // The room result's heading: "All placings" shares its line (round 11), instead of a line under the rows.
  readonly title?: ReactNode;
  // Names on one line, shortened where they lack room (O238): a list in a box of the room's height.
  readonly short?: boolean | undefined;
}

// The table: the rows shown.
function PlacingsTable(p: PlacingsProps & { readonly shown: readonly Result[] }): ReactElement {
  // A phone, where the table's long words give way to short ones (./result.css).
  const phone = useDockView() === 'phone';
  const pinned = p.shown.find((r) => r.playerId === p.viewerKey);
  return (
    // It scrolls sideways at a large text size: a keyboard reaches it (axe, as the match standings' wrapper).
    <div className="round-table-wrap" role="region" aria-label="Placings" tabIndex={0}>
      <table
        className="round-table"
        data-mode={p.state.secretMode}
        data-testid="placings"
        data-sk-volatile
      >
        <caption className="sk-visually-hidden">Placings</caption>
        <PlacingsHead phased={p.state.plan !== undefined}>
          {pinned === undefined ? null : (
            <PlacingRow
              state={p.state}
              r={pinned}
              you
              marks={p.marks}
              phone={phone}
              pinned
              short={p.short}
            />
          )}
        </PlacingsHead>
        <tbody>
          {p.shown.map((r) => (
            <PlacingRow
              key={r.playerId}
              state={p.state}
              r={r}
              you={r.playerId === p.viewerKey}
              marks={p.marks}
              phone={phone}
              short={p.short}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Placings(p: PlacingsProps): ReactElement {
  const [all, setAll] = useState(false);
  const results = p.state.results ?? [];
  const rows = p.state.plan !== undefined ? byWin(results, p.state.names) : byPlace(results);
  const shown = all ? rows : rows.slice(0, TOP);
  const button =
    rows.length <= TOP ? null : (
      <button
        type="button"
        className="sk-btn round-all-placings"
        aria-expanded={all}
        data-testid="all-placings"
        onClick={() => {
          setAll((was) => !was);
        }}
      >
        {all ? 'Top 3 only' : `All placings (${String(rows.length)})`}
      </button>
    );
  const titled = p.title !== undefined;
  return (
    <div className="round-placings">
      {titled ? (
        <div className="round-placings-head">
          {p.title}
          {button}
        </div>
      ) : null}
      <PlacingsTable {...p} shown={shown} />
      <div className="round-placings-foot">
        {titled ? null : button}
        {p.foot}
      </div>
    </div>
  );
}

// The first part's one team line, when teams played.
function teamLine(state: RoundStateView): string | null {
  const teams = state.teams ?? [];
  if (teams.length === 0) return null;
  const won = teams.find((t) => t.won);
  if (won === undefined) return 'No team wins this round.';
  return `${teamName(won.team)} wins the round (+${points(won.points, 'team point')})`;
}

export function TeamLine({ state }: { readonly state: RoundStateView }): ReactElement | null {
  const line = teamLine(state);
  return line === null ? null : (
    <p className="round-team-line" data-testid="team-line">
      {line}
    </p>
  );
}

export function Teams({ state }: { readonly state: RoundStateView }): ReactElement | null {
  const teams = state.teams ?? [];
  if (teams.length === 0) return null;
  return (
    <section aria-labelledby="teams-title">
      <h2 id="teams-title">Team result</h2>
      <ul className="round-teams-result" data-testid="team-result">
        {teams.map((t) => (
          <li key={t.team}>
            <SeasonIcon season={t.team} size="1rem" /> {teamName(t.team)}:{' '}
            {points(t.points, 'team point')}
            {t.won ? ' — the winner’s team' : ''} ({points(t.members, 'player')})
          </li>
        ))}
      </ul>
    </section>
  );
}
