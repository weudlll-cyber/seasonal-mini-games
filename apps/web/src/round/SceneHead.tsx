/**
 * @file   apps/web/src/round/SceneHead.tsx
 * @module web/round
 * @brief  A scene game's slim head over its scene: the special, the banner and "Log (N)".
 *
 * Responsibility: a scene game (`GameWeb.layout` 'scene', O208, 02 §12.1) has no list and no
 *                 info column, so what their heads carried stands in one line over the scene:
 *                 on a desktop the special's whole sentence (./InfoParts SpecialLine, T150; a
 *                 phone's pill has its note), the event banner for 5 s (./SpecialBanner, O35)
 *                 and the button to the whole list with the events, "Log (N)" (T150), whose
 *                 count is the Log panel's (./RoundLog logSize). The layout is ./roundScene.css.
 * Depends on:     react, ./InfoParts, ./RoundLog, ./SpecialBanner
 * Used by:        ./RoundBody
 * Spec:           docs/spec/02-game-guess-the-number.md §12, §12.1; docs/spec/03-seasonal-specials.md §6
 */
import type { ReactElement } from 'react';

import { SpecialLine } from './InfoParts.js';
import { logSize, type LogProps, type MoreRows } from './RoundLog.js';
import { SpecialBanner } from './SpecialBanner.js';

export function SceneHead(p: {
  readonly log: Omit<LogProps, 'kind' | 'phone'>;
  readonly banner: string | null;
  readonly more: MoreRows;
  // The special's sentence on a desktop; null on a phone, whose pill says it.
  readonly rule: string | null;
}): ReactElement {
  return (
    <div className="round-scene-head">
      {p.rule === null ? null : <SpecialLine state={p.log.state} rule={p.rule} />}
      <SpecialBanner text={p.banner} />
      <button
        ref={p.more.button}
        type="button"
        className="sk-btn round-log-all"
        aria-expanded={p.more.open}
        data-testid="list-all"
        onClick={p.more.toggle}
      >
        Log ({logSize(p.log)})
      </button>
    </div>
  );
}
