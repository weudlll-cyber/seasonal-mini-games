/**
 * @file   games/safecracker/web/Dial.tsx
 * @module games/safecracker/web
 * @brief  The vault's dial: the digits in use on a fixed, upright ring; the inner disc turns.
 *
 * Responsibility: 02b §10.1 (O208). The numbers 0 to the last digit in use stand round a fixed
 *                 outer ring, each placed by its angle but never rotated, so every number reads
 *                 upright; only the inner disc turns, its pointer to the digit given (the last the
 *                 viewer typed or tried), and rests at the top before any. A fallen digit is struck
 *                 on the ring (a thick line through it, muted, its name "7, fallen"), so the ring is
 *                 also the Leaf Fall panel (02b §10). The ring is a list named "Digits in use"; the
 *                 disc is a picture named for its digit. The turn's motion is ./vault.css's.
 * Depends on:     react, @smg/ui (movingOnTransition: marked while it turns, kit K171)
 * Used by:        ./Vault
 * Spec:           docs/spec/02b-game-safecracker.md §10, §10.1
 */
import { movingOnTransition } from '@smg/ui';
import type { CSSProperties, ReactElement } from 'react';

// The ring's numbers sit at this share of the dial's half-width from its centre.
const RADIUS = 41;

// Where a number stands on the ring: its centre, in per cent of the ring's box (0 at the top,
// clockwise). Placed, not rotated: the number stays upright.
export function ringSpot(digit: number, digits: number): { left: string; top: string } {
  const a = (2 * Math.PI * digit) / digits;
  const at = (n: number): string => `${(50 + RADIUS * n).toFixed(2)}%`;
  return { left: at(Math.sin(a)), top: at(-Math.cos(a)) };
}

// The inner disc's turn to point at a digit, in degrees (0 before any digit).
export const dialTurn = (digit: number | null, digits: number): number =>
  digit === null ? 0 : (360 * digit) / digits;

export function Dial(p: {
  readonly digits: number;
  readonly fallen: readonly number[];
  readonly digit: number | null;
}): ReactElement {
  const turn = { '--sc-turn': `${String(dialTurn(p.digit, p.digits))}deg` } as CSSProperties;
  return (
    <div className="sc-dial">
      <ul className="sc-ring" aria-label="Digits in use" data-testid="dial-ring">
        {Array.from({ length: p.digits }, (_, d) => {
          const gone = p.fallen.includes(d);
          return (
            <li
              key={d}
              className="sc-ring-digit"
              style={ringSpot(d, p.digits)}
              data-fallen={gone}
              aria-label={gone ? `${String(d)}, fallen` : String(d)}
            >
              {d}
            </li>
          );
        })}
      </ul>
      <div
        className="sc-dial-disc"
        style={turn}
        role="img"
        aria-label={p.digit === null ? 'Dial at rest' : `Dial at ${String(p.digit)}`}
        data-testid="dial-disc"
        data-digit={p.digit ?? undefined}
        {...movingOnTransition}
      >
        <span className="sc-dial-pointer" />
        <span className="sc-dial-grip" />
      </div>
    </div>
  );
}
