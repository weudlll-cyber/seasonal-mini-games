/**
 * @file   apps/web/src/round/InfoParts.tsx
 * @module web/round
 * @brief  The round's info parts: the game's panel, the desktop's special line, the phone's line.
 *
 * Responsibility: the game's panel (`RoundGamePanel`: a roster player's range, digits, wires or
 *                 legend with the hint and what has fallen, or a
 *                 spectator's; both get the open round's end and the server's time); on a desktop
 *                 the special line at the top of the info column, the special's name and its
 *                 one plain sentence, whole and wrapping (T141, T150); the special's
 *                 description lives there only; on
 *                 a phone the info line under the bar, one line of at most 48 px from the game
 *                 (`game.Line`), a button that opens the game's panel as a sheet over the rows
 *                 between the bar and the action dock, which it never covers (O48), the special's
 *                 sentence at its top (the desktop's special line).
 * Depends on:     react, @smg/contracts, @smg-game/registry/web (types), ../live/socket,
 *                 ../season/season, ./FocusPanel, ./PlayerMarker (colours), ./panels
 * Used by:        ./RoundBody
 * Spec:           docs/spec/02-game-guess-the-number.md §12; docs/spec/03-seasonal-specials.md §6
 */
import type { GameWeb } from '@smg-game/registry/web';
import type { RoundStateView } from '@smg/contracts';
import type { PhasedTiming, StandingRow } from '@smg/game-sdk';
import type { ReactElement } from 'react';

import { serverNow } from '../live/socket.js';
import { SPECIALS } from '../season/season.js';
import { FocusPanel } from './FocusPanel.js';
import { colorsOf } from './PlayerMarker.js';
import type { Panels } from './panels.js';
import { roundMarks } from './playerMarks.js';

// A phased round's timing for the game's panels (04 §4.8), public facts with its result's time
// (T384); none for a guess round.
export const timingOf = (state: RoundStateView): PhasedTiming | undefined =>
  state.plan === undefined || state.opensAt === null || state.endsAt === null
    ? undefined
    : { opensAt: state.opensAt, plan: state.plan, endsAt: state.endsAt, now: serverNow };

// The game's panel: a roster player's (it only shows; guesses go through the dock), or the
// spectator's.
export function RoundGamePanel(p: {
  readonly state: RoundStateView;
  readonly game: GameWeb | null;
  // The match's standings, for a game that draws them beside its round (O200).
  readonly standings?: readonly StandingRow[] | undefined;
}): ReactElement {
  const { state, game } = p;
  if (game === null || state.game === null) {
    return <p className="smg-muted">The round starts soon.</p>;
  }
  const shared = {
    standings: p.standings,
    view: state.game,
    names: state.names,
    colors: colorsOf(state),
    // Each round player's figure code for the game's seats and lists (O212 K2).
    figures: state.figures,
    marks: roundMarks(state, game, state.you ?? null),
    viewerKey: state.you ?? null,
    season: state.season,
    specialOn: state.specialOn,
    timing: timingOf(state),
    // The open round's end by its time limit, for a game that draws the clock (Bomb Defusal).
    endsAt: state.status === 'open' ? state.endsAt : null,
    now: serverNow,
  };
  if (state.role !== 'player') return <game.Spectator {...shared} />;
  return (
    <game.Player
      {...shared}
      act={() => Promise.resolve({ ok: false })}
      canAct={false}
      frostDelayMs={state.frostDelayMs}
      waitS={null}
    />
  );
}

// The special's sentence, whole: the desktop's special line (the default) or, with its own
// class, the phone sheet's; none without a special.
export function SpecialLine(p: {
  readonly state: RoundStateView;
  readonly rule: string;
  readonly className?: string;
}): ReactElement | null {
  if (!p.state.specialOn) return null;
  const sheet = p.className !== undefined;
  return (
    <p
      className={p.className ?? 'round-special-line'}
      data-testid={sheet ? undefined : 'special-line'}
    >
      <strong>{SPECIALS[p.state.season].name}:</strong> {p.rule}
    </p>
  );
}

// The phone's info line and the game's panel behind it as a sheet.
export function PhoneLine(p: {
  readonly state: RoundStateView;
  readonly game: GameWeb | null;
  readonly panels: Panels;
  readonly rule: string;
}): ReactElement {
  const { state, game, panels } = p;
  const line =
    game === null || state.game === null ? null : (
      <game.Line
        view={state.game}
        names={state.names}
        colors={colorsOf(state)}
        season={state.season}
        specialOn={state.specialOn}
        timing={timingOf(state)}
      />
    );
  return (
    <>
      <button
        ref={panels.button('game')}
        type="button"
        className="sk-panel round-line"
        aria-expanded={panels.open === 'game'}
        data-testid="info-line"
        onClick={() => {
          panels.toggle('game');
        }}
      >
        <span className="round-line-body">{line}</span>
        <span className="round-line-more">
          <span aria-hidden="true">›</span>
          <span className="sk-visually-hidden">Details</span>
        </span>
      </button>
      <FocusPanel
        title="This round"
        open={panels.open === 'game'}
        onClose={panels.close}
        testId="game-sheet"
      >
        <SpecialLine state={state} rule={p.rule} className="round-sheet-special" />
        <RoundGamePanel state={state} game={game} />
      </FocusPanel>
    </>
  );
}
