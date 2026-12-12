/**
 * @file   packages/ui/src/scene/NameWords.tsx
 * @module ui/scene
 * @brief  A player's name as whole words: it wraps between words only, never inside one.
 *
 * Responsibility: round 11, piece 1 (O214 N4: names wrap, never an ellipsis). A browser breaks a line
 *                 after a hyphen ("bot-" / "12"), which cuts a name inside its word; every word of the
 *                 name is therefore one unbreakable unit (`.smg-name-word`, nowrap), and the spaces
 *                 between them are the only places a line may break. The text stays the name, word for
 *                 word, for a reader and a test.
 * Depends on:     react, ./nameWords.css
 * Used by:        ./SeatRing, ./CheerRow, ./Podium, games/mind-games/web/Standings
 * Spec:           docs/spec/02e-game-mind-games.md §11
 */
import type { ReactElement } from 'react';

import './nameWords.css';

export function NameWords(p: { readonly name: string }): ReactElement {
  const words = p.name.split(/\s+/);
  return (
    <>
      {words.map((word, i) => (
        // Words of one name never reorder, so the index is their key.
        <span key={i}>
          {i === 0 ? null : ' '}
          <span className="smg-name-word">{word}</span>
        </span>
      ))}
    </>
  );
}
