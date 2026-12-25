/**
 * @file   games/guess-the-number/web/FallenNumbers.tsx
 * @module games/guess-the-number/web
 * @brief  The fallen numbers of a Leaf Fall round, listed in the game panel (O58).
 *
 * Responsibility: in a round whose special is Leaf Fall, the heading "Fallen numbers (N)" and
 *                 the fallen numbers as plain chips, ascending as the view holds them, right in
 *                 the panel without opening anything. On a desktop the list is a box of three rows that scrolls
 *                 inside itself (the kit's `ScrollBox`, a Tab stop) where more numbers fell, so every number is in the
 *                 list and none is behind a button (the kit's whole-rows hook and the game's "+N more" sheet are gone,
 *                 owner decision of 2026-12-24); a phone's list shows every one. With the range hidden it is, with the guess rows, where the fallen
 *                 numbers are named (T54).
 * Depends on:     react, @smg/game-sdk (formatNumber, Season), @seasonal/kit/react (ScrollBox)
 * Used by:        ./Studio
 * Spec:           docs/spec/02-game-guess-the-number.md §12; docs/spec/03-seasonal-specials.md §2.3
 */
import { ScrollBox } from '@seasonal/kit/react';
import { formatNumber, type Season } from '@smg/game-sdk';
import type { ReactElement } from 'react';

// The panel belongs to rounds where Leaf Fall is active: autumn with its special on.
export const leafFallOn = (p: { readonly season: Season; readonly specialOn: boolean }): boolean =>
  p.season === 'autumn' && p.specialOn;

export function FallenNumbers({ removed }: { readonly removed: readonly number[] }): ReactElement {
  const n = removed.length;
  return (
    <section className="gtn-fallen" aria-labelledby="gtn-fallen-title" data-testid="fallen-panel">
      <h3 id="gtn-fallen-title" className="gtn-fallen-title" data-testid="fallen">
        Fallen numbers ({formatNumber(n)})
      </h3>
      {n === 0 ? (
        <p className="gtn-range-note">None yet.</p>
      ) : (
        // The view's fallen numbers are ascending already (the state keeps them sorted). The numbers
        // as chips: readable digits with thousands separators, nothing struck through. A box that
        // scrolls is a focus stop of its own, so the keyboard reaches the numbers behind its edge.
        <ScrollBox
          className="gtn-fallen-list"
          role="group"
          aria-label="Fallen numbers"
          tabIndex={0}
          data-testid="fallen-list"
        >
          {removed.map((v) => (
            <span key={v} className="gtn-fallen-chip">
              {formatNumber(v)}
            </span>
          ))}
        </ScrollBox>
      )}
    </section>
  );
}
