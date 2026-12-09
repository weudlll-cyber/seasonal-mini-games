/**
 * @file   apps/web/src/match/ResultBar.tsx
 * @module web/match
 * @brief  The slim game bar over a round's result and the match summary (T145).
 *
 * Responsibility: one row like the round's bar (../round/FocusBar: at most 44 px on a desktop; on
 *                 a phone the buttons take a second row where they do not fit beside the game and
 *                 the code, O211; its rules are this file's, ./match.css), in place of the app header, which the result and the
 *                 summary hide as a running round does (`focus-mode`, ../round/focus.css): the
 *                 match's title, cut with an ellipsis, its game, the match code, the host's menu
 *                 where the viewer hosts, and "Play", the way back to the lobby, which the
 *                 hidden header held; before it "Back to the call" while the website's shared
 *                 call is live (the kit's BackToCall, ./sharedCall). A phone leaves the title out and shows the code without
 *                 its label, so the game's name and the code are never cut (T150); a game's
 *                 name too long for one line there breaks between its words onto a second
 *                 line inside its chip (./match.css, T372). In website mode the
 *                 bar starts with the way back to the website, the kit's BackLink as the round's
 *                 bar and the app header have it (O173); `inBar` gives it its place and, on a
 *                 phone, the arrow alone (the kit's `sk-back-link-bar`, since v0.48.0, T477).
 * Depends on:     react, @seasonal/kit/react (BackLink, BackToCall), ../shell/router,
 *                 ../shell/session (useWebsiteMode), ./sharedCall, ./match.css
 * Used by:        ./MatchPage, ./MatchSummary
 * Spec:           docs/spec/02-game-guess-the-number.md §9, §12
 */
import { BackLink, BackToCall } from '@seasonal/kit/react';
import { useContext, type ReactElement, type ReactNode } from 'react';

import { hrefOf } from '../shell/router.js';
import { useWebsiteMode } from '../shell/session.js';
import { SharedCallContext } from './sharedCall.js';

export function ResultBar(p: {
  readonly title: string;
  readonly game: string;
  readonly code: string;
  // The host's menu, or null for everyone else.
  readonly host: ReactNode;
}): ReactElement {
  const call = useContext(SharedCallContext);
  const website = useWebsiteMode();
  return (
    <header className="result-bar" data-testid="result-bar">
      <BackLink websiteMode={website} inBar />
      <strong className="result-bar-title">{p.title}</strong>
      <span className="sk-chip result-bar-game" title={p.game} data-testid="match-game">
        {p.game}
      </span>
      <span className="result-bar-code" data-testid="result-code" data-sk-volatile>
        <span className="result-bar-label">Code </span>
        {p.code}
      </span>
      <span className="result-bar-actions">
        {p.host}
        <BackToCall callId={call} className="sk-btn result-bar-link" />
        <a className="sk-btn result-bar-link" href={hrefOf({ name: 'lobby' })}>
          Play
        </a>
      </span>
    </header>
  );
}
