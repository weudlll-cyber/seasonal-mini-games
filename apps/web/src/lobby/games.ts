/**
 * @file   apps/web/src/lobby/games.ts
 * @module web/lobby
 * @brief  The installed games (`GET /games`), loaded once per page, and a game's name by its id.
 *
 * Responsibility: one request for the list every screen that names a game shares — the
 *                 create-match form's game choice, the Play list, the Quick Test form, the
 *                 match page and its summary, and the profile's rounds (O41) — and the name for
 *                 an id, the id itself while the list loads or for a game no longer installed;
 *                 whether a game's rounds show a season (O93) and a secret mode (T347), and
 *                 whether its match chat is docked under the round (O97) and the form of the
 *                 docked chat's phone bar (O109). Once the list has arrived a screen that mounts
 *                 later starts from it; before that a round is the neutral one, with no season
 *                 colour or icon on any frame (`useRoundLook`, O197).
 * Depends on:     react, @smg/contracts (GameInfoView), ../shell/http
 * Used by:        ./Lobby, ../shell/QuickTest, ../match/MatchSummary, ../match/MatchPage,
 *                 ../boards/ProfilePage, ../round/RoundScreen
 * Spec:           docs/spec/02-game-guess-the-number.md §2 (owner decision 41); docs/spec/06-data-model-api-realtime.md §3.1
 */
import type { GameInfoView } from '@smg/contracts';
import { useEffect, useState } from 'react';

import { api } from '../shell/http.js';

let loading: Promise<readonly GameInfoView[]> | null = null;
// The list once it has arrived: a screen that mounts later (the round after the waiting page)
// starts from it, so its first frame already knows what the games show (O197).
let loaded: readonly GameInfoView[] | null = null;

// The list, requested once; a failed request is tried again by the next screen that asks.
function loadGames(): Promise<readonly GameInfoView[]> {
  loading ??= api<{ games: GameInfoView[] }>('/games')
    .then((r) => {
      loaded = r.games;
      return r.games;
    })
    .catch((error: unknown) => {
      loading = null;
      throw error;
    });
  return loading;
}

// The list, and whether its request has ended, with the list or without it: a screen whose
// layout depends on the list (the match page's docked chat) waits for that.
export function useGameList(): {
  readonly games: readonly GameInfoView[];
  readonly settled: boolean;
} {
  const [list, setList] = useState<{ games: readonly GameInfoView[]; settled: boolean }>({
    games: loaded ?? [],
    settled: loaded !== null,
  });
  useEffect(() => {
    let live = true;
    loadGames()
      .catch(() => [])
      .then((games) => {
        if (live) setList({ games, settled: true });
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);
  return list;
}

export const useGames = (): readonly GameInfoView[] => useGameList().games;

export const gameName = (games: readonly GameInfoView[], id: string): string =>
  games.find((g) => g.id === id)?.name ?? id;

// Whether the game's rounds show a season (O93); true until the list has loaded, as for every
// guess game.
const showsSeason = (games: readonly GameInfoView[], id: string): boolean =>
  games.find((g) => g.id === id)?.seasons !== false;

// The same for one game, where nothing else of the list is needed (the host form).
export const useShowsSeason = (id: string): boolean => showsSeason(useGames(), id);

// Whether the game has a secret whose mode the round bar names, "Shared" or "Individual": not
// a game without secret modes (the module's `meta.secretModes`, DECISIONS T347); true until
// the list has loaded, as for every guess game.
const showsMode = (games: readonly GameInfoView[], id: string): boolean =>
  games.find((g) => g.id === id)?.secretModes.length !== 0;

// How a running round names its game (../round/RoundScreen): `noSeason` the game's name when
// its rounds show no season, the intro's heading then (O93), else null; `mode` per showsMode.
// Until the list is known the round is the neutral one (no season colour or icon on any frame),
// so a game without seasons never shows one for a moment (O197).
export function useRoundLook(id: string): {
  readonly noSeason: string | null;
  readonly mode: boolean;
} {
  const { games, settled } = useGameList();
  return {
    noSeason: settled && showsSeason(games, id) ? null : gameName(games, id),
    mode: showsMode(games, id),
  };
}

// Whether the game docks its match chat under the round view and the result (the module's
// `meta.chatDock`, O97); false until the list has loaded, as for every guess game.
export const docksChat = (games: readonly GameInfoView[], id: string): boolean =>
  games.find((g) => g.id === id)?.chatDock === 'below';

// The docked chat's phone bar (the module's `meta.chatBar`, O109): 'line' or, by default and
// until the list has loaded, 'field' (T363).
export const chatBarOf = (games: readonly GameInfoView[], id: string): 'field' | 'line' =>
  games.find((g) => g.id === id)?.chatBar ?? 'field';
