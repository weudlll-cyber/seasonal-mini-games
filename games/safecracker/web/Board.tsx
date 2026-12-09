/**
 * @file   games/safecracker/web/Board.tsx
 * @module games/safecracker/web
 * @brief  The player's and the spectator's panel (the vault scene) and the phone's info line.
 *
 * Responsibility: both panels are the round's scene, the vault (./Vault, O208), drawn by the
 *                 platform in the stage; the player's shows the viewer's hint (shared or own) and
 *                 their own row, the spectator's only a shared hint and no own row (02b §9). The
 *                 phone's info line (`InfoLine`, T141) stays the registry's contract, though the
 *                 scene layout shows none: the compact digit strip, one chip per digit in use, a
 *                 fallen digit struck through and crossed, labelled "7, fallen", then the hint.
 * Depends on:     react, @smg/game-sdk (props), @smg-game/safecracker (types), ./text, ./Vault
 * Used by:        ./index
 * Spec:           docs/spec/02b-game-safecracker.md §7.1, §7.3, §9, §10, §10.1
 */
import type { PlayerView, SpectatorView } from '@smg-game/safecracker';
import type { PlayerPanelProps, SpectatorPanelProps } from '@smg/game-sdk';
import type { ReactElement } from 'react';

import { shortHint } from './text.js';
import { Vault } from './Vault.js';

// One small chip per digit in use, a fallen one struck and crossed.
function DigitStrip(p: {
  readonly digits: number;
  readonly fallen: readonly number[];
}): ReactElement {
  return (
    <ul className="sc-strip" aria-label="Digits in use" data-testid="digit-strip">
      {Array.from({ length: p.digits }, (_, d) => {
        const gone = p.fallen.includes(d);
        return (
          <li
            key={d}
            className="sc-chip"
            data-fallen={gone}
            aria-label={gone ? `${String(d)}, fallen` : String(d)}
          >
            {d}
            {gone ? (
              // A cross from corner to corner over the greyed digit (T153): no small badge
              // that a phone's chip turns into a "±".
              <svg className="sc-cross" viewBox="0 0 10 10" aria-hidden="true" focusable="false">
                <path d="M1 1 9 9M9 1 1 9" />
              </svg>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export function PlayerPanel(props: PlayerPanelProps): ReactElement {
  return (
    <Vault
      view={props.view as PlayerView}
      names={props.names}
      viewerKey={props.viewerKey ?? null}
      standings={props.standings}
      figures={props.figures}
    />
  );
}

export function SpectatorPanel(props: SpectatorPanelProps): ReactElement {
  return (
    <Vault
      view={props.view as SpectatorView}
      names={props.names}
      viewerKey={props.viewerKey ?? null}
      standings={props.standings}
      figures={props.figures}
    />
  );
}

// The phone's info line (T141): the compact digit strip, then the hint where there is one.
export function InfoLine(props: SpectatorPanelProps): ReactElement {
  const v = props.view as SpectatorView;
  return (
    <span className="sc-line" data-testid="sc-line">
      <DigitStrip digits={v.digits} fallen={v.fallen} />
      {v.hint === null ? null : <span className="sk-chip smg-hint">{shortHint(v.hint)}</span>}
    </span>
  );
}
