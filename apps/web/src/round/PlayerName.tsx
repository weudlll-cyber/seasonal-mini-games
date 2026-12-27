/**
 * @file   apps/web/src/round/PlayerName.tsx
 * @module web/round
 * @brief  A player's name: whole, wrapping (O214 N4); in a result's table on one line (K177).
 *
 * Responsibility: a name is shown whole, wrapping to a second line where it is longer than
 *                 its room (./playerName.css); in a result's table (`kept`) it stands on one line
 *                 and keeps its first ten characters (@smg/ui KeptName); the full name is its title.
 *                 A website member's Discord steps follow it (the kit's StepBadges); the
 *                 player's figure as a small bust goes before it (@smg/ui Bust, O212 K2); name,
 *                 bust and steps are then one element, so a grid's columns stay as they are.
 *                 What follows the name directly (`after`, the viewer's "(you)") is part of that
 *                 element, so it stands beside the name and the steps go under both.
 * Depends on:     react, @seasonal/kit/react (StepBadges), @smg/contracts (PlayerStepView),
 *                 @smg/ui (Bust, KeptName), ./playerName.css
 * Used by:        ./ResultParts, ./MatchStandings, ./RoundStandings, ./PlayersPanel (the Players
 *                 panel), ./OthersLine (the others' line), ../match/WaitingArea,
 *                 ../chat/ChatRoom; figureOf by ./ResultParts, ./PlayersPanel
 * Spec:           docs/spec/02-game-guess-the-number.md §9, §12; docs/spec/07-integration.md §7
 */
import { StepBadges } from '@seasonal/kit/react';
import type { PlayerStepView } from '@smg/contracts';
import { Bust, KeptName } from '@smg/ui';
import type { ReactElement, ReactNode } from 'react';

import './playerName.css';

// A player's figure for the bust: the server's code, else the random one from the seed.
export interface NameFigure {
  readonly code: string | undefined;
  readonly seed: string;
}

// A player's figure from a view's figure codes by player key (O212 K2): the server's code, else
// none, so the bust draws the key's random figure.
export const figureOf = (
  figures: Readonly<Record<string, string>> | undefined,
  key: string,
): NameFigure => ({ code: figures?.[key], seed: key });

export function PlayerName({
  name,
  steps,
  figure,
  kept,
  after,
}: {
  readonly name: string;
  readonly steps?: readonly PlayerStepView[] | undefined;
  readonly figure?: NameFigure | undefined;
  readonly kept?: boolean | undefined;
  // What stands directly after the name, before the steps: the viewer's "(you)" (owner decision 2026-12-15).
  readonly after?: ReactNode;
}): ReactElement {
  const shown = kept ? (
    <KeptName name={name} />
  ) : (
    <span className="player-name" title={name}>
      {name}
    </span>
  );
  const stepped = steps !== undefined && steps.length > 0;
  if (!stepped && figure === undefined && (after === undefined || after === null)) return shown;
  return (
    <span className="player-named">
      {figure === undefined ? null : <Bust code={figure.code} seed={figure.seed} />}
      {/* The name and its steps are one part beside the bust, so a narrow column wraps inside it
          and never puts the bust on a line of its own. */}
      <span className="player-label">
        {shown}
        {after}
        {stepped ? <StepBadges steps={steps} /> : null}
      </span>
    </span>
  );
}
