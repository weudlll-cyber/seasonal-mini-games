/**
 * @file   apps/web/src/match/EndMatch.tsx
 * @module web/match
 * @brief  The host menu's "End match", asked once more with its confirm sentence (O27).
 *
 * Responsibility: the kit's ConfirmButton: "End match" first shows the confirm sentence "End this
 *                 match for everyone? A running round is aborted." with End match and Cancel
 *                 (`keepLabel`, the game's own word; the same place, no window); confirmed, it closes the match
 *                 (`POST /matches/:code/close`) and every viewer then sees the match summary. A
 *                 refusal reads as a sentence under the question, which stays open.
 * Depends on:     react, @seasonal/kit/react, ../round/roundText, ../shell/http
 * Used by:        ./HostMenu
 * Spec:           docs/spec/02-game-guess-the-number.md §2; docs/spec/06-data-model-api-realtime.md §3.1
 */
import { ConfirmButton } from '@seasonal/kit/react';
import type { ReactElement } from 'react';

import { codeText } from '../round/roundText.js';
import { api, ApiError } from '../shell/http.js';

const END_MATCH_CONFIRM = 'End this match for everyone? A running round is aborted.';

export function EndMatch({
  code,
  done,
}: {
  readonly code: string;
  // After the match was closed.
  readonly done: () => void;
}): ReactElement {
  // A refusal is the kit's `{ ok: false, error }` with the game's own sentence for the code.
  const end = async (): Promise<unknown> => {
    try {
      await api(`/matches/${code}/close`, { method: 'POST', body: {} });
      return { ok: true };
    } catch (error: unknown) {
      return { ok: false, error: codeText(error instanceof ApiError ? error.code : undefined) };
    }
  };
  return (
    <div className="smg-row host-end">
      {/* Destructive from the first click: it ends the match for everyone (night 6). */}
      <ConfirmButton
        label="End match"
        question={END_MATCH_CONFIRM}
        confirmLabel="End match"
        keepLabel="Cancel"
        danger
        action={end}
        onDone={done}
      />
    </div>
  );
}
