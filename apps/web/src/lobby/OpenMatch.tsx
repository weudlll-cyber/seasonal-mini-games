/**
 * @file   apps/web/src/lobby/OpenMatch.tsx
 * @module web/lobby
 * @brief  The host's form that opens a match: the game, the title, the team switch, and behind
 *         "More settings" the players at most and the website's list.
 *
 * Responsibility: a form of the game they choose (O41) for hosts (`match.create`): its title,
 *                 whether it is a team match (O34) and the button; behind "More settings", closed
 *                 by default (O198, the kit's `useDisclosure`), the players at most and whether the
 *                 website lists the match (on by default, O125). The fold's fields stay in the
 *                 page, so their values are sent whether it is open or closed, and a field the
 *                 browser finds invalid or the server refuses opens it and takes the focus. Sends
 *                 `POST /matches` and goes to the new match, a refusal in plain words. The form
 *                 is a Tab stop while it scrolls inside its column (`useScrollingBox`).
 * Depends on:     react, @seasonal/kit/react, @smg/contracts, ../components/fields,
 *                 ../components/useScrollingBox,
 *                 ../match/formHelp, ../round/roundText, ../shell/http, ../shell/router, ./games
 * Used by:        ./Lobby
 * Spec:           docs/spec/02-game-guess-the-number.md §2; docs/spec/06-data-model-api-realtime.md §3.1
 */
import { ActionMessage, type Disclosure, useDisclosure } from '@seasonal/kit/react';
import {
  MATCH_PLAYERS_MAX,
  MATCH_PLAYERS_MIN,
  MATCH_TITLE_MAX,
  type MatchSummaryView,
} from '@smg/contracts';
import {
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type RefObject,
  type SyntheticEvent,
} from 'react';

import { ChoiceField, NumberField, SwitchField, TextField } from '../components/fields.js';
import { useScrollingBox } from '../components/useScrollingBox.js';
import { FORM_HELP } from '../match/formHelp.js';
import { codeText } from '../round/roundText.js';
import { api, ApiError } from '../shell/http.js';
import { navigate } from '../shell/router.js';
import { useGames } from './games.js';

// A refusal in plain words, and whether it is about the players at most (the match too large).
interface Refusal {
  readonly text: string;
  readonly tooLarge: boolean;
}

// Opens the match and goes to it; a refusal in plain words.
function useOpenMatch() {
  const [problem, setProblem] = useState<Refusal | null>(null);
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
        setProblem({
          text: worded ? codeText(code) : 'The match could not be opened.',
          tooLarge: code === 'MATCH_TOO_LARGE',
        });
      });
  };
  return { problem, openWith };
}

type OpenForm = ReturnType<typeof useOpenForm>;

// The fields an ordinary match needs are in the form; the rarely used ones (the players at most and
// the website's list, O125, on by default) are behind "More settings", closed by default (O198).
// The fold's fields stay in the page while it is closed, so their values are sent as ever, and a
// field the browser finds invalid, or the server refuses, opens the fold and takes the focus.
function MoreSettings(p: {
  readonly choice: Pick<OpenForm['choice'], 'maxPlayers' | 'setMaxPlayers'>;
  readonly switches: Pick<OpenForm['switches'], 'showOnWebsite' | 'setShowOnWebsite'>;
  readonly fold: Disclosure;
  readonly panel: RefObject<HTMLDivElement | null>;
}): ReactElement {
  const { fold, choice, switches } = p;
  return (
    <div onKeyDown={fold.onKeyDown}>
      <button
        ref={fold.button}
        type="button"
        className="sk-btn lobby-more"
        aria-expanded={fold.open}
        aria-controls={fold.panelId}
        onClick={fold.toggle}
      >
        More settings
      </button>
      <div
        ref={p.panel}
        id={fold.panelId}
        className="lobby-more-panel smg-stack"
        hidden={!fold.open}
      >
        <NumberField
          label="Players at most"
          value={choice.maxPlayers}
          min={MATCH_PLAYERS_MIN}
          max={MATCH_PLAYERS_MAX}
          onChange={choice.setMaxPlayers}
        />
        <SwitchField
          label="Show on the website"
          help={FORM_HELP.showOnWebsite}
          checked={switches.showOnWebsite}
          testId="show-on-website"
          onChange={switches.setShowOnWebsite}
        />
      </div>
    </div>
  );
}

// Opens the fold and focuses the field behind it that the browser found invalid, or that the
// server's refusal is about (the match too large: the players at most).
function useFoldFocus(fold: Disclosure, problem: Refusal | null) {
  const panel = useRef<HTMLDivElement>(null);
  // The field to focus once the fold is open (it cannot take the focus while it is hidden).
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const { open, show } = fold;
  // A refusal about the players at most (the first field of the fold).
  useEffect(() => {
    if (problem?.tooLarge === true) {
      setTarget(panel.current?.querySelector('input') ?? null);
      show();
    }
  }, [problem, show]);
  useEffect(() => {
    if (open && target !== null) {
      target.focus();
      setTarget(null);
    }
  }, [open, target]);
  // The browser's own check stops the submit at a field it cannot focus while hidden.
  const onInvalid = (e: SyntheticEvent): void => {
    if (!open && panel.current?.contains(e.target as Node) === true) {
      setTarget(e.target as HTMLElement);
      show();
    }
  };
  return { panel, onInvalid };
}

// The form's values and its sending.
function useOpenForm(games: ReturnType<typeof useGames>) {
  // The host's choice, or the first game until they choose (O41).
  const [chosen, setChosen] = useState('');
  const [title, setTitle] = useState('');
  // The form's start value is 50 players, which the host may raise up to the most a match may have: the
  // setting `match.maxPlayers`, set by an admin (500 unless changed, O15). The server refuses more.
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
  // The form is a Tab stop while it scrolls inside its column, and says "More below" where its
  // content continues (../components/useScrollingBox).
  const attach = useScrollingBox();
  const fold = useDisclosure();
  const { panel, onInvalid } = useFoldFocus(fold, problem);
  return (
    <form
      ref={attach}
      className="sk-panel smg-stack lobby-open sk-scroll-box"
      onSubmit={open}
      onInvalidCapture={onInvalid}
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
        maxLength={MATCH_TITLE_MAX}
        testId="match-title"
        onChange={choice.setTitle}
      />
      <SwitchField
        label="Team match"
        help={FORM_HELP.teamMatch}
        checked={switches.teamMatch}
        testId="team-match"
        onChange={switches.setTeamMatch}
      />
      <MoreSettings {...{ choice, switches, fold, panel }} />
      {problem === null ? null : <ActionMessage tone="error">{problem.text}</ActionMessage>}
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
