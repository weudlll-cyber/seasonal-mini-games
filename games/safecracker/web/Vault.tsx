/**
 * @file   games/safecracker/web/Vault.tsx
 * @module games/safecracker/web
 * @brief  Seasonal Safecracker's round scene: the vault in the shared scene frame.
 *
 * Responsibility: 02b §10.1 (O208). The shared frame (@smg/ui SceneFrame: the match standings, the
 *                 object, the ranking with the viewer's own row pinned) with the game's object, the
 *                 vault: the code's line ("4-digit code, digits 0–9") and Spring Herald's hint over
 *                 a steel safe door with two hinges, a blinking red lamp and a slow shimmer; on the
 *                 door one wheel per digit of the code ("?", the hint's digit in its wheel), the dial
 *                 (./Dial: the digits in use on a fixed ring, a fallen one struck, the inner disc
 *                 turned to the last digit the viewer typed or else tried) and a three-spoke handle;
 *                 the pegs' legend under the ranking's caption. A new answer to the viewer's own code makes the
 *                 door's edge glow once. The ranking's rows are the server's (`view.ranking`), each
 *                 drawn by ./RankLine. The same scene for a player and a spectator; a spectator types
 *                 and tries nothing, so their dial rests. The look is ./vault.css.
 * Depends on:     react, @smg-game/safecracker (views), @smg/game-sdk (Figures, StandingRow), @smg/ui
 *                 (SceneFrame), ./Dial, ./RankLine, ./text, ./typedDigit
 * Used by:        ./Board
 * Spec:           docs/spec/02b-game-safecracker.md §10, §10.1; docs/spec/02-game-guess-the-number.md §12.1
 */
import type { Hint, PlayerView, SpectatorView } from '@smg-game/safecracker';
import type { Figures, StandingRow } from '@smg/game-sdk';
import { SceneFrame } from '@smg/ui';
import { useRef, type ReactElement } from 'react';

import { Dial } from './Dial.js';
import { PegLegend, RankLine, rankSignature, type RankRow } from './RankLine.js';
import { codeLine, freeHint } from './text.js';
import { useTypedDigit } from './typedDigit.js';

// A spectator's view, or a player's with their own codes.
type VaultView = SpectatorView & Partial<Pick<PlayerView, 'guesses'>>;
type OwnCode = PlayerView['guesses'][number];

export interface VaultProps {
  readonly view: VaultView;
  readonly names: Readonly<Record<string, string>>;
  readonly viewerKey: string | null;
  readonly standings?: readonly StandingRow[] | undefined;
  // Each player's figure code by key, for the ranking rows' busts (O212 K2).
  readonly figures?: Figures | undefined;
}

// The viewer's newest code, or null (a spectator, or no code yet).
function newest(guesses: readonly OwnCode[] | undefined): OwnCode | null {
  return (guesses ?? []).reduce<OwnCode | null>(
    (a, g) => (a === null || g.receiveSeq > a.receiveSeq ? g : a),
    null,
  );
}

// One wheel per digit of the code: "?" each, the hint's digit in its own wheel.
function Wheels(p: { readonly length: number; readonly hint: Hint | null }): ReactElement {
  return (
    <ol className="sc-wheels" aria-label="The code's digits" data-testid="wheels">
      {Array.from({ length: p.length }, (_, i) => {
        const known = p.hint?.position === i ? p.hint.digit : null;
        const place = `Digit ${String(i + 1)}`;
        return (
          <li
            key={i}
            className="sc-wheel"
            data-hint={known !== null}
            aria-label={known === null ? `${place}: unknown` : `${place}: hint, ${String(known)}`}
          >
            {known ?? '?'}
          </li>
        );
      })}
    </ol>
  );
}

// The handle: a hub with three spokes, for the eye only.
const Handle = (): ReactElement => (
  <span className="sc-handle" aria-hidden="true">
    <span className="sc-spoke" />
    <span className="sc-spoke" />
    <span className="sc-spoke" />
    <span className="sc-hub" />
  </span>
);

function VaultObject(p: { readonly view: VaultView }): ReactElement {
  const v = p.view;
  const typed = useTypedDigit();
  const last = newest(v.guesses);
  const tried = last === null ? null : Number(last.value.slice(-1));
  // A new answer to the viewer's own code (not the one there on arrival) makes the door glow once.
  const answered = last?.feedback == null ? null : String(last.receiveSeq);
  const first = useRef(answered);
  const react = answered !== null && answered !== first.current;
  return (
    <div className="sc-vault">
      <div className="sc-facts">
        <p className="sc-line" data-testid="code-line">
          {codeLine(v.length, v.digits)}
        </p>
        {v.hint === null ? null : (
          <p className="sc-hint" data-testid="hint">
            {freeHint(v.hint)}
          </p>
        )}
      </div>
      <div className="sc-door" data-testid="vault-door">
        {/* The steel's look, for the eye only: hinges, the lamp, the shimmer, a reaction's glow. */}
        <span className="sc-hinge sc-hinge--top" aria-hidden="true" />
        <span className="sc-hinge sc-hinge--bottom" aria-hidden="true" />
        <span className="sc-lamp sk-after-fit" aria-hidden="true" />
        <span className="sc-shimmer sk-after-fit" aria-hidden="true" />
        {react ? (
          <span key={answered} className="sc-door-react sk-after-fit" aria-hidden="true" />
        ) : null}
        <Wheels length={v.length} hint={v.hint} />
        <Dial digits={v.digits} fallen={v.fallen} digit={typed ?? tried} />
        <Handle />
      </div>
    </div>
  );
}

export function Vault(p: VaultProps): ReactElement {
  const { length } = p.view;
  const renderRow = (r: RankRow): ReactElement => (
    <RankLine
      row={r}
      name={p.names[r.playerId] ?? r.playerId}
      you={r.playerId === p.viewerKey}
      length={length}
    />
  );
  // The object fits anew when its parts change in number (a hint, fallen digits).
  const fitKey = [p.view.hint === null, p.view.fallen.length, length];
  return (
    <SceneFrame
      look="sc-vault-room"
      object={<VaultObject view={p.view} />}
      standings={p.standings}
      viewerKey={p.viewerKey}
      ranking={{
        ...p.view.ranking,
        renderRow,
        signature: rankSignature,
        legend: <PegLegend />,
        figures: p.figures,
        // A phone: one whole row under the viewer's pinned own row; more would push the safe under the input (O283, accepted by the owner: O285).
        phoneRows: 1,
      }}
      fitKey={fitKey.join('|')}
    />
  );
}
