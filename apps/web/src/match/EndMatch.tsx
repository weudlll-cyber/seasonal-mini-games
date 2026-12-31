/**
 * @file   apps/web/src/match/EndMatch.tsx
 * @module web/match
 * @brief  The host menu's "End match", asked once more with its confirm sentence (O27).
 *
 * Responsibility: a button that first shows the confirm sentence "End this match for everyone? A
 *                 running round is aborted." with End match and Cancel (the kit's ConfirmButton says
 *                 "Keep" and the game's word stays "Cancel": a block never changes a visible word);
 *                 confirmed, it closes the match (`POST /matches/:code/close`) and every viewer then
 *                 sees the match summary. The End match button is the kit's ActionButton: busy while
 *                 it runs, a refusal as a sentence under it, the question stays open.
 * Depends on:     react, @seasonal/kit/react, ../round/roundText, ../shell/http
 * Used by:        ./HostMenu
 * Spec:           docs/spec/02-game-guess-the-number.md §2; docs/spec/06-data-model-api-realtime.md §3.1
 */
import { ActionButton } from '@seasonal/kit/react';
import { useId, useState, type ReactElement } from 'react';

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
  const [asking, setAsking] = useState(false);
  const questionId = useId();
  // A refusal is the kit's `{ ok: false, error }` with the game's own sentence for the code.
  const end = async (): Promise<unknown> => {
    try {
      await api(`/matches/${code}/close`, { method: 'POST', body: {} });
      return { ok: true };
    } catch (error: unknown) {
      return { ok: false, error: codeText(error instanceof ApiError ? error.code : undefined) };
    }
  };
  if (!asking) {
    return (
      <div className="smg-row host-end">
        {/* Destructive from the first click: it ends the match for everyone (night 6). */}
        <button
          type="button"
          className="sk-btn sk-btn--danger"
          onClick={() => {
            setAsking(true);
          }}
        >
          End match
        </button>
      </div>
    );
  }
  return (
    <div className="smg-stack host-end" role="group" aria-labelledby={questionId}>
      <p id={questionId}>{END_MATCH_CONFIRM}</p>
      <div className="smg-row">
        <ActionButton tone="danger" action={end} onDone={done}>
          End match
        </ActionButton>
        <button
          type="button"
          className="sk-btn"
          onClick={() => {
            setAsking(false);
          }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
