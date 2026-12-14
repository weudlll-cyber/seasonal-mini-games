/**
 * @file   apps/web/src/round/PlayerName.tsx
 * @module web/round
 * @brief  A player's name, whole: a longer one wraps (O214 N4), or ends in an ellipsis where one line is asked for.
 *
 * Responsibility: a name is shown whole, wrapping to a second line where it is longer than
 *                 its room (./playerName.css); the full name is also its title. `short` keeps it on
 *                 one line instead, shortened where it lacks room, never below 10 characters (@smg/ui
 *                 ShortName, O238).
 *                 A website member's Discord steps follow it (the kit's StepBadges); the
 *                 player's figure as a small bust goes before it (@smg/ui Bust, O212 K2); name,
 *                 bust and steps are then one element, so a grid's columns stay as they are.
 * Depends on:     react, @seasonal/kit/react (StepBadges), @smg/contracts (PlayerStepView),
 *                 @smg/ui (Bust, ShortName), ./playerName.css
 * Used by:        ./ResultParts, ./MatchStandings, ./RoundStandings, ./RoundSide (the Players
 *                 panel), ./OthersLine (the others' line), ../match/WaitingArea,
 *                 ../chat/ChatRoom; figureOf by ./ResultParts, ./RoundSide
 * Spec:           docs/spec/02-game-guess-the-number.md §9, §12; docs/spec/07-integration.md §7
 */
import { StepBadges } from '@seasonal/kit/react';
import type { PlayerStepView } from '@smg/contracts';
import { Bust, ShortName } from '@smg/ui';
import type { ReactElement } from 'react';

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
  short = false,
}: {
  readonly name: string;
  readonly steps?: readonly PlayerStepView[] | undefined;
  readonly figure?: NameFigure | undefined;
  readonly short?: boolean | undefined;
}): ReactElement {
  const shown = (
    <span className="player-name" title={name}>
      {short ? <ShortName name={name} /> : name}
    </span>
  );
  const stepped = steps !== undefined && steps.length > 0;
  if (!stepped && figure === undefined) return shown;
  return (
    <span className="player-named">
      {figure === undefined ? null : <Bust code={figure.code} seed={figure.seed} />}
      {/* The name and its steps are one part beside the bust, so a narrow column wraps inside it
          and never puts the bust on a line of its own. */}
      <span className="player-label">
        {shown}
        {stepped ? <StepBadges steps={steps} /> : null}
      </span>
    </span>
  );
}
