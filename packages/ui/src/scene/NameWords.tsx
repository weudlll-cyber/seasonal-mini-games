/**
 * @file   packages/ui/src/scene/NameWords.tsx
 * @module ui/scene
 * @brief  A player's name as whole words: it wraps between words only, never inside one.
 *
 * Responsibility: round 11, piece 1 (O214 N4: names wrap, never an ellipsis). A browser breaks a line
 *                 after a hyphen ("bot-" / "12"), which cuts a name inside its word; every word of the
 *                 name is therefore one unbreakable unit (`.smg-name-word`, nowrap), and the spaces
 *                 between them are the only places a line may break. The text stays the name, word for
 *                 word, for a reader and a test. After each underscore of a word stands a `<wbr>`,
 *                 shown only in a `.smg-name-fit` box, so a word too wide for it breaks there first
 *                 (round 22).
 * Depends on:     react, ./nameWords.css
 * Used by:        ./SeatRing, ./SceneFrame, ./CheerRow, ./Podium, games/mind-games/web/Standings
 * Spec:           docs/spec/02e-game-mind-games.md §11
 */
import { Fragment, type ReactElement, type ReactNode } from 'react';

import './nameWords.css';

// A word with a place to break after each underscore.
const breakable = (word: string): ReactNode =>
  word.split(/(?<=_)/).map((part, i) => (
    // Parts of one word never reorder, so the index is their key.
    <Fragment key={i}>
      {i === 0 ? null : <wbr />}
      {part}
    </Fragment>
  ));

export function NameWords(p: { readonly name: string }): ReactElement {
  const words = p.name.split(/\s+/);
  return (
    <>
      {words.map((word, i) => (
        // Words of one name never reorder, so the index is their key.
        <span key={i}>
          {i === 0 ? null : ' '}
          <span className="smg-name-word">{breakable(word)}</span>
        </span>
      ))}
    </>
  );
}
