/**
 * @file   apps/web/src/match/RunningControls.tsx
 * @module web/match
 * @brief  The host's controls while a round runs: Start (a created round), End and Abort.
 *
 * Responsibility: Start round for a round still only created, End round, and Abort round with
 *                 its reason (02 §4, §9, §11), each sent as the round's intent through the kit's
 *                 ActionButton (busy while it runs, a refusal as one sentence under the button);
 *                 after an action the caller learns whether it worked (it closes the menu then).
 *                 Shown in ./HostMenu (O125).
 * Depends on:     react, @seasonal/kit/react, ../live/socket, ../round/roundText
 * Used by:        ./HostMenu
 * Spec:           docs/spec/02-game-guess-the-number.md §4, §9, §11
 */
import { ActionButton } from '@seasonal/kit/react';
import { useState, type ReactElement } from 'react';

import { intent } from '../live/socket.js';
import { codeText } from '../round/roundText.js';

export function RunningControls({
  roundId,
  created,
  done,
}: {
  roundId: string | undefined;
  created: boolean;
  // After an action: whether it worked.
  done: (ok: boolean) => void;
}): ReactElement {
  const [reason, setReason] = useState('');
  // The intent's answer as the kit's action reads it: a refusal is `{ ok: false, error }`.
  const send = (t: string, data: object) => async (): Promise<unknown> => {
    const answer = await intent(t, { roundId, ...data });
    if (answer.ok) return answer;
    done(false);
    return { ok: false, error: codeText(answer.code) };
  };
  const finished = (): void => {
    done(true);
  };
  return (
    <div className="smg-row">
      {created ? (
        <ActionButton tone="primary" action={send('round.start', {})} onDone={finished}>
          Start round
        </ActionButton>
      ) : null}
      <ActionButton action={send('round.end', {})} onDone={finished}>
        End round
      </ActionButton>
      <input
        className="sk-input"
        placeholder="Reason to abort"
        value={reason}
        onChange={(e) => {
          setReason(e.target.value);
        }}
        aria-label="Reason to abort"
      />
      <ActionButton
        tone="danger"
        disabled={reason.trim() === ''}
        action={send('round.abort', { reason })}
        onDone={finished}
      >
        Abort round
      </ActionButton>
    </div>
  );
}
