/**
 * @file   apps/web/src/lobby/OpenMatch.tsx
 * @module web/lobby
 * @brief  The host's form that opens a match: the game, the title, the players at most, and the
 *         match's two switches.
 *
 * Responsibility: a form of the game they choose (O41) for hosts (`match.create`): its title,
 *                 players at most, whether it is a team match (O34) and whether the website lists
 *                 it (on by default, O125); sends `POST /matches` and goes to the new match, a
 *                 refusal in plain words. The form is a Tab stop while it scrolls inside its
 *                 column (the kit's `useScrollTabStop`).
 * Depends on:     react, @seasonal/kit/react, @smg/contracts, ../components/fields,
 *                 ../match/formHelp, ../round/roundText, ../shell/http, ../shell/router, ./games
 * Used by:        ./Lobby
 * Spec:           docs/spec/02-game-guess-the-number.md §2; docs/spec/06-data-model-api-realtime.md §3.1
 */
import { useScrollTabStop } from '@seasonal/kit/react';
import type { MatchSummaryView } from '@smg/contracts';
import { useState, type ReactElement, type SyntheticEvent } from 'react';

import { ChoiceField, NumberField, SwitchField, TextField } from '../components/fields.js';
import { FORM_HELP } from '../match/formHelp.js';
import { codeText } from '../round/roundText.js';
import { api, ApiError } from '../shell/http.js';
import { navigate } from '../shell/router.js';
import { useGames } from './games.js';

// Opens the match and goes to it; a refusal in plain words.
function useOpenMatch() {
  const [problem, setProblem] = useState<string | null>(null);
  const openWith = (body: {
    gameId: string;
    title: string;
    maxPlayers: number;
    teamMatch: boolean;
    showOnWebsite: boolean;
  }): void => {
    api<MatchSummaryView>('/matches', { method: 'POST', body })
      .then((m) => {
        navigate({ name: 'match', code: m.code });
      })
      .catch((error: unknown) => {
        const code = error instanceof ApiError ? error.code : '';
        const worded = code === 'MATCH_TOO_LARGE' || code === 'MAINTENANCE';
        setProblem(worded ? codeText(code) : 'The match could not be opened.');
      });
  };
  return { problem, openWith };
}

// The match's two switches: season teams (O34) and the website's list (O125, on by default;
// the host may switch it off now or while the match is open).
function MatchSwitches(p: {
  readonly teamMatch: boolean;
  readonly setTeamMatch: (on: boolean) => void;
  readonly showOnWebsite: boolean;
  readonly setShowOnWebsite: (on: boolean) => void;
}): ReactElement {
  return (
    <>
      <SwitchField
        label="Team match"
        help={FORM_HELP.teamMatch}
        checked={p.teamMatch}
        testId="team-match"
        onChange={p.setTeamMatch}
      />
      <SwitchField
        label="Show on the website"
        help={FORM_HELP.showOnWebsite}
        checked={p.showOnWebsite}
        testId="show-on-website"
        onChange={p.setShowOnWebsite}
      />
    </>
  );
}

// The form's values and its sending.
function useOpenForm(games: ReturnType<typeof useGames>) {
  // The host's choice, or the first game until they choose (O41).
  const [chosen, setChosen] = useState('');
  const [title, setTitle] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(50);
  const [teamMatch, setTeamMatch] = useState(true);
  const [showOnWebsite, setShowOnWebsite] = useState(true);
  const { problem, openWith } = useOpenMatch();
  const gameId = chosen === '' ? (games[0]?.id ?? '') : chosen;
  const open = (e: SyntheticEvent): void => {
    e.preventDefault();
    openWith({ gameId, title, maxPlayers, teamMatch, showOnWebsite });
  };
  const choice = { gameId, setChosen, title, setTitle, maxPlayers, setMaxPlayers };
  const switches = { teamMatch, setTeamMatch, showOnWebsite, setShowOnWebsite };
  return { choice, switches, problem, open };
}

export function OpenMatch(): ReactElement {
  const games = useGames();
  const { choice, switches, problem, open } = useOpenForm(games);
  // The form is a Tab stop while it scrolls inside its column (../shell/pageFits.css).
  const scrolls = useScrollTabStop();
  return (
    <form
      ref={scrolls}
      className="sk-panel smg-stack lobby-open"
      onSubmit={open}
      data-testid="open-match"
    >
      <h2>Open a match</h2>
      <ChoiceField
        label="Game"
        help={FORM_HELP.game}
        value={choice.gameId}
        options={games.map((g) => ({ value: g.id, label: g.name }))}
        testId="match-game"
        onChange={choice.setChosen}
      />
      <TextField
        label="Title"
        value={choice.title}
        maxLength={80}
        testId="match-title"
        onChange={choice.setTitle}
      />
      <NumberField
        label="Players at most"
        value={choice.maxPlayers}
        min={2}
        max={1_000}
        onChange={choice.setMaxPlayers}
      />
      <MatchSwitches {...switches} />
      {problem === null ? null : (
        <p role="alert" className="round-refusal">
          {problem}
        </p>
      )}
      <button
        type="submit"
        className="sk-btn sk-btn--primary"
        disabled={games.length === 0 || choice.title.trim() === ''}
      >
        Open match
      </button>
    </form>
  );
}
