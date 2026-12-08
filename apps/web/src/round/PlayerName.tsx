/**
 * @file   apps/web/src/round/PlayerName.tsx
 * @module web/round
 * @brief  A player's name on one line: never broken inside a word, shortened with an ellipsis.
 *
 * Responsibility: a name stays whole on its line (a hyphen in "bot-03" is no break point);
 *                 when it is longer than its room it ends in an ellipsis, and focus (Tab) or a
 *                 tap shows it in full; the full name is its accessible name and its title.
 *                 A website member's Discord steps follow it (the kit's StepBadges); the
 *                 player's figure as a small bust goes before it (@smg/ui Bust, O212 K2); name,
 *                 bust and steps are then one element, so a grid's columns stay as they are.
 * Depends on:     react, @seasonal/kit/react (StepBadges), @smg/contracts (PlayerStepView),
 *                 @smg/ui (Bust), ./playerName.css
 * Used by:        ./ResultParts, ./MatchStandings, ./RoundStandings, ./RoundSide (the Players
 *                 panel), ./OthersLine (the others' line), ../match/WaitingArea,
 *                 ../chat/ChatRoom; figureOf by ./ResultParts, ./RoundSide
 * Spec:           docs/spec/02-game-guess-the-number.md §9, §12; docs/spec/07-integration.md §7
 */
import { StepBadges } from '@seasonal/kit/react';
import type { PlayerStepView } from '@smg/contracts';
import { Bust } from '@smg/ui';
import { useState, type ReactElement } from 'react';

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
}: {
  readonly name: string;
  readonly steps?: readonly PlayerStepView[] | undefined;
  readonly figure?: NameFigure | undefined;
}): ReactElement {
  const [full, setFull] = useState(false);
  const shown = (
    <span
      className="player-name"
      data-full={full}
      title={name}
      // Reachable by keyboard, so a shortened name can be read in full (WCAG 1.4.10).
      tabIndex={0}
      onClick={() => {
        setFull((f) => !f);
      }}
      onBlur={() => {
        setFull(false);
      }}
    >
      {name}
    </span>
  );
  const stepped = steps !== undefined && steps.length > 0;
  if (!stepped && figure === undefined) return shown;
  return (
    <span className="player-named">
      {figure === undefined ? null : <Bust code={figure.code} seed={figure.seed} />}
      {shown}
      {stepped ? <StepBadges steps={steps} /> : null}
    </span>
  );
}
