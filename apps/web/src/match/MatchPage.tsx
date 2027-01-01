/**
 * @file   apps/web/src/match/MatchPage.tsx
 * @module web/match
 * @brief  One match: loads it and its round, and gives them to what shows them (./MatchBody).
 *
 * Responsibility: reads the match and its round (../live/useMatch, ../live/useRound, kept between two
 *                 rounds by ../live/useSteadyRound), the match chat, the viewer's own part of a phased
 *                 match, the host's menu with the next round's last form values, and gives them to
 *                 ./MatchBody, which lays out the waiting page of 02 §2 (./WaitingPage), the round view
 *                 alone in focus mode (O46; O16: the host gets the same view and plays along; the host's
 *                 controls and the match chat are panels from its bar, ../round/FocusShell) or the result
 *                 (./ResultBar, the next round's box, the chat beside it or docked under it; ./DockedMatch).
 *                 The host's last round settings are kept here, so the next round's form is prefilled
 *                 whichever layout made them; without them, the last round's season and halving (T209) and
 *                 its inactivity limit and warning (O75, `keptOf`). A closed or aborted match shows its
 *                 summary (./MatchSummary, O27). A match that does not exist says so; one that is on its way
 *                 shows the kit's loading line.
 * Depends on:     react, @seasonal/kit/react, @smg-game/registry/web, @smg/contracts, ../chat/useRoomChat,
 *                 ../live/*, ../lobby/games, ./GamePrefs, ./HostMenu, ./MatchBody, ./MatchSummary,
 *                 ./roundFields, ./match.css, ./matchWaiting.css, ./waiting.css
 * Used by:        ../shell/AppShell
 * Spec:           docs/spec/02-game-guess-the-number.md §2, §4, §11; docs/spec/03-seasonal-specials.md §5
 */
import { LoadState } from '@seasonal/kit/react';
import { GAME_SCREENS } from '@smg-game/registry/web';
import type { MatchDetailsView } from '@smg/contracts';
import { useState, type ReactElement } from 'react';

import { useRoomChat } from '../chat/useRoomChat.js';
import { useMatch } from '../live/useMatch.js';
import { useRound, type RoundLive } from '../live/useRound.js';
import { useSteadyRound } from '../live/useSteadyRound.js';
import { useGameList } from '../lobby/games.js';
import { useOwnPart } from './GamePrefs.js';
import { HostConsole, HostMenu, hosts, type Values } from './HostMenu.js';
import { MatchBody } from './MatchBody.js';
import { MatchSummary } from './MatchSummary.js';
import { keptOf } from './roundFields.js';
import './match.css';
import './matchWaiting.css';
import './waiting.css';

export function MatchPage({ code }: { readonly code: string }): ReactElement {
  const { match, missing, reload } = useMatch(code);
  const live = useSteadyRound(match, useRound(match?.round?.id ?? null));
  // Whether the game docks its chat decides the page's layout: shown only once that is known, so
  // the round view is not built a second time under a finger.
  const { settled } = useGameList();
  if (missing)
    return (
      <section className="sk-panel">
        <h1>No such match</h1>
        <p>Check the code and try again.</p>
      </section>
    );
  if (match === null || !settled) return <LoadState status="loading" />;
  // An ended match stays readable at its address as its summary (O27).
  if (match.ended !== null) return <MatchSummary match={match} viewerKey={match.you} />;
  return <MatchView match={match} live={live} reload={reload} />;
}

// The next round's form values: the host's last ones; before the host's form made a round here
// (a Quick Test's first round), the last round's (T209, O75).
const keptValues = (last: Values | null, live: RoundLive, gameId: string): Values | null =>
  last ?? (live.state === null ? null : keptOf(live.state, GAME_SCREENS[gameId]));

// The next round's form values the host menu holds: the host's last ones, else the last round's.
function useKept(live: RoundLive, gameId: string) {
  const [last, setLast] = useState<Values | null>(null);
  return { last: keptValues(last, live, gameId), setLast };
}

// The match with what its hooks load: the chat, the viewer's own part and the host's menu.
function MatchView(p: {
  readonly match: MatchDetailsView;
  readonly live: RoundLive;
  readonly reload: () => Promise<void>;
}): ReactElement {
  const { match, live } = p;
  const refresh = (): void => {
    void p.reload();
    void live.reload();
  };
  const chat = useRoomChat({ kind: 'match', code: match.code });
  const own = useOwnPart(match, p.reload);
  const menu = {
    match,
    roundStatus: live.state?.status ?? null,
    reload: refresh,
    ...useKept(live, match.gameId),
  };
  return (
    <MatchBody
      match={match}
      live={live}
      own={own}
      chat={chat}
      hostMenu={<HostMenu {...menu} />}
      host={hosts(match) ? (close) => <HostConsole {...menu} close={close} /> : null}
      refresh={refresh}
    />
  );
}
