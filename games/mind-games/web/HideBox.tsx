/**
 * @file   games/mind-games/web/HideBox.tsx
 * @module games/mind-games/web
 * @brief  The box "Hide my switches", on the scene and in the pre-picks panel.
 *
 * Responsibility: one checkbox with its label; the caller gives the tooltip that fits where the
 *                 box stands (the round's scene or the pre-picks) and what a change does.
 * Depends on:     react
 * Used by:        ./MindInput, ./PrefsPanel
 * Spec:           docs/spec/02e-game-mind-games.md §6.3, §11
 */
import type { ReactElement } from 'react';

export function HideBox(p: {
  readonly hide: boolean;
  readonly set: (hide: boolean) => void;
  readonly title: string;
}): ReactElement {
  return (
    <label className="mg-hide" title={p.title}>
      <input
        type="checkbox"
        checked={p.hide}
        onChange={(e) => {
          p.set(e.target.checked);
        }}
      />{' '}
      Hide my switches
    </label>
  );
}
