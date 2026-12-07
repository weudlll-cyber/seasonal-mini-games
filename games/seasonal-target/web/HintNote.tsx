/**
 * @file   games/seasonal-target/web/HintNote.tsx
 * @module games/seasonal-target/web
 * @brief  Spring Herald's free hint on the room's plaque, behind a "Hint" button in a low window.
 *
 * Responsibility: the highlighted "Free hint: …" line (02d §8.1, O35, O61) on the plaque; in a
 *                 window under 400 px high (a phone on its side with the keyboard open) the line
 *                 would leave the board no room, so it is a one-line "Hint" button that opens it
 *                 as a sheet at the bottom, closed by Close, the button or Escape, as the Fallen
 *                 tiles do (./FallenCells, O210 F4). The words are the same in both.
 * Depends on:     react, @seasonal/kit/react (useDisclosure), @smg-game/seasonal-target (types),
 *                 ./words, ./hint.css
 * Used by:        ./GridLines
 * Spec:           docs/spec/02d-game-seasonal-target.md §8.1, §11.1
 */
import type { QuarterPair } from '@smg-game/seasonal-target';
import { useDisclosure } from '@seasonal/kit/react';
import type { ReactElement } from 'react';

import { freeHint } from './words.js';
import './hint.css';

export function HintNote({ hint }: { readonly hint: QuarterPair }): ReactElement {
  const sheet = useDisclosure();
  return (
    <section
      className="st-hint-note"
      aria-label="Free hint"
      data-open={sheet.open}
      onKeyDown={sheet.onKeyDown}
    >
      <button
        ref={sheet.button}
        type="button"
        className="sk-btn st-hint-toggle"
        aria-expanded={sheet.open}
        aria-controls={sheet.panelId}
        onClick={sheet.toggle}
        data-testid="hint-toggle"
      >
        Hint
      </button>
      <div id={sheet.panelId} className="st-hint-body">
        <p className="st-hint" data-testid="hint">
          {freeHint(hint)}
        </p>
        <button type="button" className="sk-btn st-hint-close" onClick={sheet.close}>
          Close
        </button>
      </div>
    </section>
  );
}
