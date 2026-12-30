/**
 * @file   apps/web/src/match/JoinLeave.tsx
 * @module web/match
 * @brief  Joining or leaving a match: one button, and a refusal in plain words.
 *
 * Responsibility: "Join match" for a signed-in viewer who may join and is not in the match,
 *                 "Leave match" for a player in it (the kit's ActionButton: busy while the
 *                 call runs, a refusal in plain words under it); nothing for the host or once the
 *                 match is closed or aborted (02 §2). The server decides; the page reloads the match.
 * Depends on:     react, @seasonal/kit/react, @smg/contracts, ../round/roundText, ../shell/http,
 *                 ../shell/session
 * Used by:        ./MatchPage
 * Spec:           docs/spec/02-game-guess-the-number.md §2
 */
import type { MatchDetailsView } from '@smg/contracts';
import { ActionButton } from '@seasonal/kit/react';
import type { ReactElement } from 'react';

import { codeText } from '../round/roundText.js';
import { api, ApiError } from '../shell/http.js';
import { useSession } from '../shell/session.js';

export function JoinLeave({
  match,
  reload,
}: {
  readonly match: MatchDetailsView;
  readonly reload: () => void;
}): ReactElement | null {
  const { can } = useSession();
  if (
    match.youHost ||
    !can('match.join') ||
    match.status === 'closed' ||
    match.status === 'aborted'
  )
    return null;
  // A refusal is the kit's `{ ok: false, error }` with the game's sentence for the code; the match
  // is reloaded either way.
  const go = (what: 'join' | 'leave') => async (): Promise<unknown> => {
    try {
      await api(`/matches/${match.code}/${what}`, { method: 'POST', body: {} });
      return { ok: true };
    } catch (error) {
      return { ok: false, error: codeText(error instanceof ApiError ? error.code : undefined) };
    } finally {
      reload();
    }
  };
  return (
    <div className="smg-row">
      {match.youPlayer ? (
        <ActionButton action={go('leave')}>Leave match</ActionButton>
      ) : (
        <ActionButton tone="primary" action={go('join')}>
          Join match
        </ActionButton>
      )}
    </div>
  );
}
